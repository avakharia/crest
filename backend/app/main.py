from dotenv import load_dotenv
load_dotenv()

import logging
import json
from flask import Flask, jsonify, request
from flask_cors import CORS
from app.screener import run_screener, get_stock_details, get_steer_analysis
from app.technical_analyzer import get_sec_filings

# --- Load Ticker Data on Startup ---
try:
    with open('app/data/tickers.json', 'r') as f:
        TICKER_LIST = json.load(f)
    logging.info(f"Successfully loaded {len(TICKER_LIST)} tickers.")
except FileNotFoundError:
    TICKER_LIST = []
    logging.error("tickers.json not found. Search will not work.")

# --- App Initialization ---
app = Flask(__name__)
CORS(app)

# ... (Gauge and Steer routes remain the same) ...
@app.route('/api/gauge', methods=['GET'])
def gauge():
    logging.info("Gauge endpoint hit")
    return jsonify({"message": "Gauge: This feature is under development."})

@app.route('/api/steer', methods=['GET'])
def steer():
    logging.info("Steer endpoint hit")
    return jsonify({"message": "Steer: This feature is under development."})


@app.route('/api/scout', methods=['GET'])
def scout():
    logging.info("Scout endpoint hit with a GET request for detailed data.")
    
    filters = request.args.to_dict()
    
    if not filters:
        logging.error("No filters provided in scout request")
        return jsonify({"error": "No filter data provided"}), 400
        
    logging.info(f"Received filters: {filters}")
    
    try:
        # run_screener now returns a list of dictionary objects
        stock_data = run_screener(filters)
        logging.info(f"Screener found data for {len(stock_data)} tickers.")
        # We can directly jsonify the list of dictionaries
        return jsonify(stock_data)
    except Exception as e:
        logging.error(f"An error occurred in the main scout route: {e}", exc_info=True)
        return jsonify({"error": str(e)}), 500

# 2. Add the new route for fetching a single stock's data
@app.route('/api/stock/<ticker>', methods=['GET'])
def stock_details(ticker):
    """
    Returns detailed information for a single stock ticker.
    """
    logging.info(f"Stock details endpoint hit for ticker: {ticker}")
    
    details = get_stock_details(ticker.upper())
    
    if details:
        return jsonify(details)
    else:
        return jsonify({"error": f"Could not retrieve data for ticker '{ticker}'"}), 404

# --- 2. Add the New Search Endpoint ---
@app.route('/api/search', methods=['GET'])
def search_tickers():
    """
    Searches the loaded ticker list based on a query parameter.
    """
    query = request.args.get('q', '').lower()
    
    # Don't search if the query is too short
    if len(query) < 1:
        return jsonify([])

    # Filter the list for tickers or names that start with the query
    suggestions = [
        item for item in TICKER_LIST
        if item['ticker'].lower().startswith(query) or item['name'].lower().startswith(query)
    ]
    
    # Return a limited number of suggestions (e.g., the top 10)
    return jsonify(suggestions[:10])

@app.route('/api/steer', methods=['POST'])
def steer_analysis():
    """
    Receives filters from the Steer page and returns analysis.
    """
    data = request.get_json()
    tickers = data.get('tickers')
    time_period = data.get('timePeriod')
    investment_period = data.get('investmentPeriod')

    if not tickers:
        return jsonify({"error": "Ticker(s) must be provided."}), 400

    analysis_results = get_steer_analysis(tickers, time_period, investment_period)
    return jsonify(analysis_results)

@app.route('/api/filings/<ticker>', methods=['GET'])
def get_paginated_filings(ticker):
    """
    Returns a paginated list of SEC filings for a given ticker.
    """
    # Get the 'page' from the query string, default to page 1
    page = request.args.get('page', 1, type=int)
    
    filings = get_sec_filings(ticker.upper(), page)
    
    if filings is not None:
        return jsonify(filings)
    else:
        return jsonify({"error": f"Could not retrieve filings for ticker '{ticker}'"}), 404

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)