import yfinance as yf
import talib
import pandas as pd
import numpy as np
import logging
from edgartools import Company
from datetime import datetime, timedelta

def perform_technical_analysis(ticker, time_period, investment_period):
    """
    Performs Trend, Momentum, Volatility, and Volume analysis using TA-Lib.
    """
    
    # 1. Map user-friendly time period to yfinance period string
    period_map = {
        'Last 1 month': '1mo', 'Last 6 months': '6mo',
        'Last 1 year': '1y', 'Last 5 years': '5y'
    }
    yf_period = period_map.get(time_period, '1y')

    # Fetch historical data
    stock_hist = yf.Ticker(ticker).history(period=yf_period)
    if stock_hist.empty:
        return {}
    
    close = stock_hist['Close']
    high = stock_hist['High']
    low = stock_hist['Low']
    volume = stock_hist['Volume']

    # 2. Define indicator periods based on investment style
    short_period = 20
    medium_period = 50
    long_period = 200

    if investment_period == 'Short Term':
        primary_sma = talib.SMA(close, timeperiod=short_period)
        secondary_sma = talib.SMA(close, timeperiod=medium_period)
    elif investment_period == 'Medium Term':
        primary_sma = talib.SMA(close, timeperiod=medium_period)
        secondary_sma = talib.SMA(close, timeperiod=long_period)
    else: # Long Term
        primary_sma = talib.SMA(close, timeperiod=long_period)
        secondary_sma = talib.SMA(close, timeperiod=long_period) # Compare against itself or a longer one if available

    # --- Analysis Point Generation ---
    analysis_points = {
        'trend_analysis_points': [],
        'momentum_analysis_points': [],
        'volatility_analysis_points': [],
        'volume_analysis_points': []
    }

    # 3. Trend Analysis
    last_price = close.iloc[-1]
    last_primary_sma = primary_sma.iloc[-1]
    if last_price > last_primary_sma:
        analysis_points['trend_analysis_points'].append(f"Price is trading above its key {primary_sma.name}, a bullish signal.")
    else:
        analysis_points['trend_analysis_points'].append(f"Price is below its key {primary_sma.name}, a bearish signal.")
    
    if primary_sma.iloc[-1] > secondary_sma.iloc[-1]:
         analysis_points['trend_analysis_points'].append("Shorter-term moving average is above the longer-term average, confirming an uptrend.")
    else:
         analysis_points['trend_analysis_points'].append("A 'Death Cross' pattern may be forming as the shorter-term average is below the longer-term, a bearish indicator.")

    # 4. Momentum Analysis
    rsi = talib.RSI(close, timeperiod=14)
    last_rsi = rsi.iloc[-1]
    if last_rsi > 70:
        analysis_points['momentum_analysis_points'].append(f"RSI is {last_rsi:.2f}, indicating the stock may be overbought and due for a pullback.")
    elif last_rsi < 30:
        analysis_points['momentum_analysis_points'].append(f"RSI is {last_rsi:.2f}, indicating the stock may be oversold and poised for a potential bounce.")
    else:
        analysis_points['momentum_analysis_points'].append(f"RSI at {last_rsi:.2f} is in neutral territory, suggesting balanced momentum.")

    # 5. Volatility Analysis
    upper_band, middle_band, lower_band = talib.BBANDS(close, timeperiod=20)
    if last_price > upper_band.iloc[-1]:
        analysis_points['volatility_analysis_points'].append("Price has broken above the upper Bollinger Band, signaling high volatility and a potential overbought condition.")
    elif last_price < lower_band.iloc[-1]:
         analysis_points['volatility_analysis_points'].append("Price has dropped below the lower Bollinger Band, signaling a potential oversold bounce.")
    
    atr = talib.ATR(high, low, close, timeperiod=14)
    avg_price = close.mean()
    volatility_pct = (atr.iloc[-1] / avg_price) * 100
    analysis_points['volatility_analysis_points'].append(f"The Average True Range suggests a daily price volatility of approximately {volatility_pct:.2f}%.")

    # 6. Volume Analysis
    obv = talib.OBV(close, volume)
    obv_sma = talib.SMA(obv, timeperiod=20)
    if obv.iloc[-1] > obv_sma.iloc[-1]:
        analysis_points['volume_analysis_points'].append("On-Balance Volume is trending upwards, suggesting that volume is confirming the price trend (smart money accumulating).")
    else:
        analysis_points['volume_analysis_points'].append("On-Balance Volume is trending downwards, a potential warning that volume does not support the current price action.")

    # 7. Signal Trend Generation (for the last 10 days)
    signal_trend = []
    buy_signals_total = 0
    sell_signals_total = 0
    neutral_signals_total = 0
    # Define a larger set of indicators to create a more nuanced daily score
    # We will use 5 indicators for a score out of 5
    macd, macdsignal, _ = talib.MACD(close, fastperiod=12, slowperiod=26, signalperiod=9)

    for i in range(-10, 0):
        daily_score = 0
        
        # Indicator 1: Price vs. Primary SMA
        if close.iloc[i] > primary_sma.iloc[i]: daily_score += 1
        
        # Indicator 2: Price vs. Secondary SMA
        if close.iloc[i] > secondary_sma.iloc[i]: daily_score += 1
            
        # Indicator 3: RSI
        if rsi.iloc[i] > 50: daily_score += 1
        
        # Indicator 4: MACD
        if macd.iloc[i] > macdsignal.iloc[i]: daily_score += 1

        # Indicator 5: On-Balance Volume
        if obv.iloc[i] > obv_sma.iloc[i]: daily_score += 1

        # Determine overall signal and count for summary
        if daily_score >= 4:
            signal = 'Buy'
            buy_signals_total += 1
        elif daily_score <= 1:
            signal = 'Sell'
            sell_signals_total += 1
        else: # Score of 2 or 3
            signal = 'Neutral'
            neutral_signals_total += 1
        
        # THE FIX: Calculate buy/sell percentage for THAT DAY
        buy_pct_daily = f"{daily_score / 5 * 100:.0f}%"
        sell_pct_daily = f"{(5 - daily_score) / 5 * 100:.0f}%"

        signal_trend.append({
            'date': stock_hist.index[i].strftime('%Y-%m-%d'), 
            'signal': signal,
            'buy_pct': buy_pct_daily,
            'sell_pct': sell_pct_daily
        })
    
    total_days = len(signal_trend)
    analysis_points['signal_trend'] = signal_trend
    analysis_points['signal_summary'] = {
        'buy_pct': f"{(buy_signals_total / total_days) * 100:.0f}%",
        'sell_pct': f"{(sell_signals_total / total_days) * 100:.0f}%",
        'neutral_pct': f"{(neutral_signals_total / total_days) * 100:.0f}%"
    }

    return analysis_points

def get_sec_filings(ticker, time_period):
    """
    Fetches recent SEC filings for a given ticker using edgartools.
    """
    try:
        # 1. Map time period to a start date
        end_date = datetime.now()
        if time_period == 'Last 1 month':
            start_date = end_date - timedelta(days=30)
        elif time_period == 'Last 6 months':
            start_date = end_date - timedelta(days=180)
        elif time_period == 'Last 5 years':
            start_date = end_date - timedelta(days=365*5)
        else: # Default to 'Last 1 year'
            start_date = end_date - timedelta(days=365)
        
        start_date_str = start_date.strftime('%Y-%m-%d')
        
        # 2. Get the Company object
        company = Company(ticker)
        
        # 3. Get the filings within the date range
        filings = company.get_filings(start_date=start_date_str)
        
        # 4. Format the filings for the frontend
        filings_list = []
        for filing in filings:
            filings_list.append({
                'accession_number': filing.accession_no,
                'form': filing.form,
                'filing_date': filing.filing_date.strftime('%Y-%m-%d'),
                'file_url': filing.get_file_url() # URL to the raw filing document
            })
            
        # The library returns them in descending order by default.
        return filings_list

    except Exception as e:
        logging.error(f"Failed to fetch SEC filings for {ticker} with edgartools: {e}")
        return []