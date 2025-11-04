import pandas as pd
from finvizfinance.screener.overview import Overview
from finvizfinance.screener.valuation import Valuation
from finvizfinance.screener.ownership import Ownership
from finvizfinance.screener.performance import Performance
from finvizfinance.screener.technical import Technical
from finvizfinance.quote import finvizfinance # 1. Import the quote class
import logging
import json

def run_screener(filters):
    """
    Runs a detailed screen by surgically merging unique data from multiple views.
    """
    logging.info(f"[screener.py] Using 'finvizfinance' with filters: {filters}")

    try:
        # Initialize all the different screener views
        foverview = Overview()
        fvaluation = Valuation()
        fownership = Ownership()
        fperformance = Performance()
        ftechnical = Technical()

        # Set the same filters for all views
        for screener_view in [foverview, fvaluation, fownership, fperformance, ftechnical]:
            screener_view.set_filter(filters_dict=filters)

        # Fetch the base DataFrame from the 'Overview' view. This contains 'Avg Volume'.
        merged_df = foverview.screener_view(verbose=0)
        if merged_df.empty:
            logging.warning("[screener.py] Initial overview screen returned no results.")
            return []

        # Get Valuation data
        df_valuation = fvaluation.screener_view(verbose=0)
        if not df_valuation.empty:
            merged_df = pd.merge(merged_df, df_valuation[['Ticker', 'P/E']], on='Ticker', how='left')

        # Get Ownership data
        df_ownership = fownership.screener_view(verbose=0)
        if not df_ownership.empty:
            merged_df = pd.merge(merged_df, df_ownership[['Ticker', 'Insider Own', 'Inst Own']], on='Ticker', how='left')
        
        # Get Performance data
        df_performance = fperformance.screener_view(verbose=0)
        if not df_performance.empty:
            perf_cols = ['Ticker', 'Perf Month', 'Perf Quart', 'Perf Year', 'Perf YTD']
            merged_df = pd.merge(merged_df, df_performance[perf_cols], on='Ticker', how='left')

        # Get Technical data
        df_technical = ftechnical.screener_view(verbose=0)
        if not df_technical.empty:
            # ======================= THE FIX =======================
            # Only select 'RSI' from the technical view. 'Avg Volume' is already in merged_df.
            merged_df = pd.merge(merged_df, df_technical[['Ticker', 'RSI']], on='Ticker', how='left')

        # Rename columns to match what the frontend expects
        merged_df.rename(columns={
            'Change': 'Change %',
            'Perf Month': 'Perf 1M',
            'Perf Quart': 'Perf 3M',
            'Perf Year': 'Perf 1Y',
        }, inplace=True)
        
        # Add a placeholder for the missing column
        merged_df['Perf 5Y'] = 'N/A'

        # Convert the final DataFrame to a list of dictionaries (JSON)
        result_json = merged_df.to_json(orient='records')
        result_list = json.loads(result_json)
        
        logging.info(f"[screener.py] Successfully merged data for {len(result_list)} tickers.")
        return result_list

    except Exception as e:
        logging.error("[screener.py] An exception occurred during the screening process.", exc_info=True)
        return []
    
# 2. Add this new function to get details for a single stock
def get_stock_details(ticker):
    """
    Fetches all available details for a single stock ticker.
    """
    try:
        logging.info(f"[screener.py] Fetching details for single ticker: {ticker}")
        stock = finvizfinance(ticker)
        
        # The 'stock.ticker_fundament' method returns a dictionary with all data
        stock_fundament = stock.ticker_fundament()
        
        # The library returns data with different keys, so we need to standardize them
        # to match what the frontend results table expects.
        details = {
            'Ticker': stock_fundament.get('Ticker', ticker),
            'Company': stock_fundament.get('Company', 'N/A'),
            'Market Cap': stock_fundament.get('Market Cap', 'N/A'),
            'Price': stock_fundament.get('Price', 'N/A'),
            'Change %': stock_fundament.get('Change', 'N/A'),
            'Target Price': stock_fundament.get('Target Price', 'N/A'),
            'P/E': stock_fundament.get('P/E', 'N/A'),
            'RSI': stock_fundament.get('RSI (14)', 'N/A'),
            'Volume': stock_fundament.get('Volume', 'N/A'),
            'Avg Volume': stock_fundament.get('Avg Volume', 'N/A'),
            'Insider Own': stock_fundament.get('Insider Own', 'N/A'),
            'Inst Own': stock_fundament.get('Inst Own', 'N/A'),
            'Perf 1M': stock_fundament.get('Perf Month', 'N/A'),
            'Perf 3M': stock_fundament.get('Perf Quart', 'N/A'),
            'Perf YTD': stock_fundament.get('Perf YTD', 'N/A'),
            'Perf 1Y': stock_fundament.get('Perf Year', 'N/A'),
            'Perf 5Y': 'N/A' # Not provided by this method
        }
        
        logging.info(f"Successfully fetched details for {ticker}")
        return details

    except Exception as e:
        logging.error(f"Could not fetch details for ticker '{ticker}'. Error: {e}", exc_info=True)
        return None