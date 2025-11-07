import yfinance as yf
import talib
import pandas as pd
import numpy as np
import logging
import os
from sec_api import QueryApi, ExtractorApi
import requests # 1. Import the requests library
from bs4 import BeautifulSoup # 2. Import BeautifulSoup

# --- API Client Initialization (remains the same) ---
try:
    queryApi = QueryApi(api_key=os.environ["SEC_API_KEY"])
    extractorApi = ExtractorApi(api_key=os.environ["SEC_API_KEY"])
    logging.info("sec-api clients initialized successfully.")
except Exception as e:
    logging.error(f"Failed to initialize sec-api clients: {e}")
    queryApi = None
    extractorApi = None

# This function is correct and does not need changes.
def perform_technical_analysis(ticker, time_period, investment_period):
    # ... (full implementation of TA-Lib logic)
    period_map = {'Last 1 month': '1mo', 'Last 6 months': '6mo', 'Last 1 year': '1y', 'Last 5 years': '5y'}
    yf_period = period_map.get(time_period, '1y')
    stock_hist = yf.Ticker(ticker).history(period=yf_period)
    if stock_hist.empty: return {}
    close, high, low, volume = stock_hist['Close'], stock_hist['High'], stock_hist['Low'], stock_hist['Volume']
    short_period, medium_period, long_period = 20, 50, 200
    if investment_period == 'Short Term': primary_sma, secondary_sma = talib.SMA(close, short_period), talib.SMA(close, medium_period)
    elif investment_period == 'Medium Term': primary_sma, secondary_sma = talib.SMA(close, medium_period), talib.SMA(close, long_period)
    else: primary_sma, secondary_sma = talib.SMA(close, long_period), talib.SMA(close, long_period)
    analysis_points = {'trend_analysis_points': [], 'momentum_analysis_points': [], 'volatility_analysis_points': [], 'volume_analysis_points': []}
    last_price, last_primary_sma = close.iloc[-1], primary_sma.iloc[-1]
    if last_price > last_primary_sma: analysis_points['trend_analysis_points'].append(f"Price is trading above its key {primary_sma.name}, a bullish signal.")
    else: analysis_points['trend_analysis_points'].append(f"Price is below its key {primary_sma.name}, a bearish signal.")
    if primary_sma.iloc[-1] > secondary_sma.iloc[-1]: analysis_points['trend_analysis_points'].append("Shorter-term moving average is above the longer-term average, confirming an uptrend.")
    else: analysis_points['trend_analysis_points'].append("A 'Death Cross' pattern may be forming as the shorter-term average is below the longer-term, a bearish indicator.")
    rsi = talib.RSI(close, 14); last_rsi = rsi.iloc[-1]
    if last_rsi > 70: analysis_points['momentum_analysis_points'].append(f"RSI is {last_rsi:.2f}, indicating the stock may be overbought.")
    elif last_rsi < 30: analysis_points['momentum_analysis_points'].append(f"RSI is {last_rsi:.2f}, indicating the stock may be oversold.")
    else: analysis_points['momentum_analysis_points'].append(f"RSI at {last_rsi:.2f} is in neutral territory.")
    upper_band, _, lower_band = talib.BBANDS(close, 20)
    if last_price > upper_band.iloc[-1]: analysis_points['volatility_analysis_points'].append("Price has broken above the upper Bollinger Band, signaling high volatility.")
    elif last_price < lower_band.iloc[-1]: analysis_points['volatility_analysis_points'].append("Price has dropped below the lower Bollinger Band, signaling a potential oversold bounce.")
    atr = talib.ATR(high, low, close, 14)
    analysis_points['volatility_analysis_points'].append(f"The Average True Range suggests a daily price volatility of approximately {(atr.iloc[-1] / close.mean()) * 100:.2f}%.")
    obv = talib.OBV(close, volume); obv_sma = talib.SMA(obv, 20)
    if obv.iloc[-1] > obv_sma.iloc[-1]: analysis_points['volume_analysis_points'].append("On-Balance Volume is trending upwards, confirming the price trend.")
    else: analysis_points['volume_analysis_points'].append("On-Balance Volume is trending downwards, a potential warning sign.")
    signal_trend = []; buy_signals_total, sell_signals_total, neutral_signals_total = 0, 0, 0
    macd, macdsignal, _ = talib.MACD(close, 12, 26, 9)
    for i in range(-10, 0):
        daily_score = sum([close.iloc[i] > primary_sma.iloc[i], close.iloc[i] > secondary_sma.iloc[i], rsi.iloc[i] > 50, macd.iloc[i] > macdsignal.iloc[i], obv.iloc[i] > obv_sma.iloc[i]])
        if daily_score >= 4: signal, buy_signals_total = 'Buy', buy_signals_total + 1
        elif daily_score <= 1: signal, sell_signals_total = 'Sell', sell_signals_total + 1
        else: signal, neutral_signals_total = 'Neutral', neutral_signals_total + 1
        signal_trend.append({'date': stock_hist.index[i].strftime('%Y-%m-%d'), 'signal': signal, 'buy_pct': f"{daily_score / 5 * 100:.0f}%", 'sell_pct': f"{(5 - daily_score) / 5 * 100:.0f}%"})
    total_days = len(signal_trend)
    analysis_points['signal_trend'] = signal_trend
    analysis_points['signal_summary'] = {'buy_pct': f"{(buy_signals_total / total_days) * 100:.0f}%", 'sell_pct': f"{(sell_signals_total / total_days) * 100:.0f}%", 'neutral_pct': f"{(neutral_signals_total / total_days) * 100:.0f}%"}
    return analysis_points


def get_filing_summary(filing_url):
    """
    FIXED: This function now uses a robust, two-step process to get a summary.
    1. Try to extract the structured 'Item 1' (Business Description).
    2. If that fails, fall back to scraping the raw text from the URL.
    """
    logging.info(f"Fetching summary for URL: {filing_url}")
    if not extractorApi:
        return "Summary not available (API not configured)."

    # --- Plan A: Try to extract the structured 'Business Description' section ---
    try:
        summary_text = extractorApi.get_section(filing_url=filing_url, section="1", return_type="text")
        # If text is very short, it's likely not a real summary, so we should fall back.
        if len(summary_text) < 100:
             raise ValueError("Section '1' is too short, likely not a real summary.")
        logging.info("Successfully extracted summary from Section 1.")
        return (summary_text[:400] + '...') if len(summary_text) > 400 else summary_text
    
    # --- Plan B: Fallback if Plan A fails (e.g., for an 8-K) ---
    except Exception as e:
        logging.warning(f"Could not extract Section 1 (reason: {e}). Falling back to raw text scrape.")
        try:
            # 3. Use requests to download the HTML content of the filing
            headers = {'User-Agent': 'Your Name or Company your@email.com'}
            response = requests.get(filing_url, headers=headers)
            response.raise_for_status() # Will raise an error for bad responses (4xx or 5xx)

            # 4. Use BeautifulSoup to parse the HTML and extract all text
            soup = BeautifulSoup(response.text, 'html.parser')
            full_text = soup.get_text(separator=' ', strip=True)

            # Return the first 400 characters as a summary
            return (full_text[:400] + '...') if len(full_text) > 400 else full_text

        except Exception as web_err:
            logging.error(f"Final fallback failed. Could not scrape URL {filing_url}: {web_err}")
            return "Summary could not be generated."

# The get_sec_filings function is correct and remains unchanged.
def get_sec_filings(ticker, page):
    """
    Fetches a paginated list of SEC filings and calls the robust summary function.
    """
    # ... (This function's implementation is correct and does not need to change) ...
    if not queryApi: return []
    try:
        page_size = 6
        from_index = (page - 1) * page_size
        query = { "query": { "query_string": { "query": f"ticker:{ticker} AND formType:(\"10-K\", \"10-Q\", \"8-K\")" }}, "from": str(from_index), "size": str(page_size), "sort": [{ "filedAt": { "order": "desc" } }] }
        response = queryApi.get_filings(query)
        filings = response.get('filings', [])
        filings_list = []
        for filing in filings:
            summary = get_filing_summary(filing['linkToFilingDetails'])
            filings_list.append({ 'accession_number': filing['accessionNo'], 'form': filing['formType'], 'filing_date': filing['filedAt'].split('T')[0], 'file_url': filing['linkToFilingDetails'], 'summary': summary })
        return filings_list
    except Exception as e:
        logging.error(f"Failed to fetch SEC filings for {ticker} with sec-api: {e}")
        return []

    except Exception as e:
        logging.error(f"Failed to fetch SEC filings for {ticker} with sec-api: {e}")
        return []