import pandas as pd
from finvizfinance.screener.overview import Overview
from finvizfinance.screener.valuation import Valuation
from finvizfinance.screener.ownership import Ownership
from finvizfinance.screener.performance import Performance
from finvizfinance.screener.technical import Technical
import yfinance as yf
import logging
import json
import concurrent.futures
from app.analysis import analyze_stock_with_gemini
from app.technical_analyzer import perform_technical_analysis, get_sec_filings # Import new filing function
from edgartools import set_identity

# --- 2. Set Your Identity for EDGAR ---
# This is required by the SEC. Replace with your actual info.
set_identity("atit.vakharia@gmail..com")

# The run_screener function is correct and remains unchanged.
def run_screener(filters):
    logging.info(f"[run_screener] Using 'finvizfinance' with filters: {filters}")
    try:
        # This function's logic is sound and does not need to be changed.
        # ... (full implementation of run_screener as provided before) ...
        foverview = Overview()
        fvaluation = Valuation()
        fownership = Ownership()
        fperformance = Performance()
        ftechnical = Technical()
        for view in [foverview, fvaluation, fownership, fperformance, ftechnical]:
            view.set_filter(filters_dict=filters)
        merged_df = foverview.screener_view(verbose=0)
        if merged_df.empty: return []
        df_valuation = fvaluation.screener_view(verbose=0)
        if not df_valuation.empty: merged_df = pd.merge(merged_df, df_valuation[['Ticker', 'P/E']], on='Ticker', how='left')
        df_ownership = fownership.screener_view(verbose=0)
        if not df_ownership.empty: merged_df = pd.merge(merged_df, df_ownership[['Ticker', 'Insider Own', 'Inst Own']], on='Ticker', how='left')
        df_performance = fperformance.screener_view(verbose=0)
        if not df_performance.empty: merged_df = pd.merge(merged_df, df_performance[['Ticker', 'Perf Month', 'Perf Quart', 'Perf Year', 'Perf YTD']], on='Ticker', how='left')
        df_technical = ftechnical.screener_view(verbose=0)
        if not df_technical.empty: merged_df = pd.merge(merged_df, df_technical[['Ticker', 'RSI', 'Beta']], on='Ticker', how='left')
        merged_df.rename(columns={'Change': 'Change %', 'Perf Month': 'Perf 1M', 'Perf Quart': 'Perf 3M', 'Perf Year': 'Perf 1Y', 'Shs Outstand': 'Shares Outstanding'}, inplace=True)
        merged_df['Perf 5Y'] = 'N/A'
        result_list = json.loads(merged_df.to_json(orient='records'))
        enriched_results = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
            future_to_stock = {executor.submit(analyze_stock_with_gemini, stock): stock for stock in result_list}
            for future in concurrent.futures.as_completed(future_to_stock):
                stock = future_to_stock[future]
                try:
                    analysis = future.result()
                    if analysis: stock.update(analysis)
                    else: raise ValueError("Analysis returned None")
                except Exception as exc:
                    logging.error(f"Analysis for {stock['Ticker']} failed: {exc}")
                    stock.update({'Momentum Sentiment': 'Error', 'Trend Sentiment': 'Error', 'Summary Points': []})
                enriched_results.append(stock)
        return enriched_results
    except Exception as e:
        logging.error(f"[run_screener] Failed with filters {filters}", exc_info=True)
        return []

def get_stock_details(ticker, time_period='Last 1 year'):
    """
    FIXED: Fetches details for a SINGLE stock by using the Screener classes
    with the 'tickers' parameter, which is available in the latest version of the library.
    """
    logging.info(f"[get_stock_details] Using yfinance to fetch details for ticker: {ticker}")
    try:
        # 2. Create a yfinance Ticker object
        stock = yf.Ticker(ticker.upper())
        
        # 3. Fetch the rich '.info' dictionary. This is the main API call.
        info = stock.info
        
        # Check if yfinance returned valid data
        if not info or 'symbol' not in info:
            logging.error(f"yfinance returned empty or invalid info for ticker: {ticker}")
            return None

        # 4. Build the clean, standardized 'details' dictionary that our frontend expects.
        # This mapping is now from yfinance keys to our standard keys.
        details = {
            'Ticker': info.get('symbol', ticker.upper()),
            'Company': info.get('longName', info.get('shortName', 'N/A')),
            'Market Cap': info.get('marketCap', 'N/A'),
            'Open': info.get('open', 'N/A'),
            'High': info.get('dayHigh', 'N/A'),
            'Low': info.get('dayLow', 'N/A'),
            'Volume': info.get('volume', 'N/A'),
            'Avg Volume': info.get('averageVolume', 'N/A'),
            '52W High': info.get('fiftyTwoWeekHigh', 'N/A'),
            '52W Low': info.get('fiftyTwoWeekLow', 'N/A'),
            'Price': info.get('currentPrice', info.get('previousClose', 'N/A')),
            # yfinance provides raw change, we calculate the percentage
            'Change %': f"{((info.get('currentPrice', 0) - info.get('previousClose', 0)) / info.get('previousClose', 1)) * 100:.2f}%" if 'currentPrice' in info and 'previousClose' in info else 'N/A',
            'Target Price': info.get('targetMeanPrice', 'N/A'),
            'P/E': info.get('trailingPE', 'N/A'),
            'EPS (ttm)': info.get('trailingEps', 'N/A'),
            'Beta': info.get('beta', 'N/A'),
            'Shares Outstanding': info.get('sharesOutstanding', 'N/A'),
            'Insider Own': f"{info.get('heldPercentInsiders', 0) * 100:.2f}%" if 'heldPercentInsiders' in info else 'N/A',
            'Inst Own': f"{info.get('heldPercentInstitutions', 0) * 100:.2f}%" if 'heldPercentInstitutions' in info else 'N/A',
            # yfinance doesn't provide RSI or simple performance metrics in '.info'. We'll mark them as N/A.
            'RSI': 'N/A', 
            'Perf 1M': 'N/A',
            'Perf 3M': 'N/A',
            'Perf YTD': 'N/A',
            'Perf 1Y': 'N/A',
            'Perf 5Y': 'N/A',
        }

        details['sec_filings'] = get_sec_filings(ticker, time_period)
        
        # 5. Perform Gemini analysis on the complete, reliable data.
        analysis = analyze_stock_with_gemini(details)
        if analysis:
            details.update(analysis)
        else:
            details.update({'Momentum Sentiment': 'Error', 'Trend Sentiment': 'Error', 'Summary Points': []})

        logging.info(f"Successfully fetched and analyzed yfinance details for {ticker}")
        return details

    except Exception as e:
        logging.error(f"[get_stock_details] Could not fetch yfinance details for ticker '{ticker}'", exc_info=True)
        return None
    
def get_steer_analysis(tickers_str, time_period, investment_period):
    """
    Fetches yfinance data for a list of tickers.
    This is a placeholder for future TA-Lib analysis.
    """
    # 1. Parse the comma-separated ticker string into a clean list
    ticker_list = [ticker.strip().upper() for ticker in tickers_str.split(',') if ticker.strip()]
    if not ticker_list: return []

    logging.info(f"Running Steer analysis for tickers: {ticker_list}")
    
    results = []
    for ticker in ticker_list:
        try:
            # 1. Get the base overview data
            stock_data = get_stock_details(ticker, time_period)
            if stock_data:
                # 2. Perform the new technical analysis
                tech_analysis = perform_technical_analysis(ticker, time_period, investment_period)
                # 3. Merge the analysis results into the main data object
                stock_data.update(tech_analysis)
                results.append(stock_data)
        except Exception as e:
            logging.error(f"Failed to process ticker '{ticker}' for Steer. Error: {e}")
            results.append({'Ticker': ticker, 'Company': 'Could not retrieve data.', 'error': True})
    
    return results