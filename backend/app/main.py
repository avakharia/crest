import logging
from flask import Flask, jsonify, request
from flask_cors import CORS
from app.screener import run_screener, get_stock_details
import json

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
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

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)