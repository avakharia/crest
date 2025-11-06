import os
import google.generativeai as genai
import logging
import json

# Configure the Gemini API
try:
    genai.configure(api_key=os.environ["GEMINI_API_KEY"])
    model = genai.GenerativeModel('gemini-2.5-flash')
    logging.info("Gemini API configured successfully.")
except Exception as e:
    logging.error(f"Failed to configure Gemini API: {e}")
    model = None

def get_analysis_prompt(stock_data):
    # ... (This function remains exactly the same as the previous correct version)
    # ... It constructs the detailed, balanced-view prompt.
    indicators = { "Price": stock_data.get("Price"), "Change": stock_data.get("Change %"), "RSI": stock_data.get("RSI"), "P/E": stock_data.get("P/E"), "Performance (1M)": stock_data.get("Perf 1M"), "Performance (1Y)": stock_data.get("Perf 1Y"), "Target Price": stock_data.get("Target Price")}
    prompt = f"""
    You are an expert financial analyst providing a balanced, data-driven summary for an investment app. 
    Analyze the following stock data to determine its short-term Momentum and overall Trend.

    **Stock Data:**
    {json.dumps(indicators, indent=2)}

    **Your Task:**
    Provide a balanced analysis. If the data suggests a negative outlook (e.g., poor performance, high P/E), you must also present a potential counter-argument or bullish case by interpreting the existing indicators creatively (e.g., 'An RSI in oversold territory could signal a potential bounce,' or 'Strong analyst target price suggests long-term confidence despite recent dips.'). Conversely, if the outlook is positive, mention potential risks (e.g., 'Strong momentum could lead to a short-term pullback.').

    Provide a response in a strict JSON format with four keys:
    1. "momentum_points": A JSON array of 3 or less bullet points for your Momentum Analysis.
    2. "trend_points": A JSON array of 3 or less bullet points for your Trend Analysis.
    3. "momentum_sentiment": Your overall sentiment for momentum. Must be one of "Good", "Neutral", or "Bad".
    4. "trend_sentiment": Your overall sentiment for the trend. Must be one of "Good", "Neutral", or "Bad".
    5. "summary_points": A JSON array of **6 or less** concise bullet points summarizing your balanced analysis. Combine points where necessary.

    **Example of a valid JSON response:**
    {{
        "momentum_points": [
            "Recent 1-month performance is negative, indicating poor short-term momentum.",
            "However, the RSI is approaching oversold territory, which could attract technical buyers."
        ],
        "momentum_sentiment": "Bad",
        "trend_points": [
            "The long-term trend over the past year has been flat, suggesting market indecision.",
            "Analyst target price remains significantly above the current price, signaling underlying confidence.",
            "A high P/E ratio indicates the stock is expensive, posing a valuation risk."
        ],
        "trend_sentiment": "Neutral",
        "summary_points": [
            "Recent performance is negative, indicating poor short-term momentum.",
            "However, the RSI is approaching oversold levels, which could attract technical buyers for a potential bounce.",
            "The long-term trend over the past year has been flat, suggesting market indecision.",
            "The analyst target price remains significantly above the current price, signaling underlying confidence from experts.",
            "A high P/E ratio indicates the stock is expensive relative to its earnings, posing a valuation risk.",
            "Overall, the stock faces short-term headwinds but has potential for a reversal based on technical indicators and analyst targets."
        ]
    }}

    Now, provide the analysis for the given stock data in this exact JSON format.
    """
    return prompt


def analyze_stock_with_gemini(stock_data):
    """
    Calls the Gemini API to get analysis and sentiment for a stock, with detailed logging.
    """
    if not model:
        logging.error("Gemini model is not available. Cannot perform analysis.")
        return None

    try:
        prompt = get_analysis_prompt(stock_data)
        logging.info(f"--- Sending Prompt to Gemini API for {stock_data.get('Ticker', 'N/A')} ---\n{prompt}\n--------------------")
        
        response = model.generate_content(prompt)
        raw_response_text = response.text
        
        logging.info(f"--- Raw Response from Gemini API ---\n{raw_response_text}\n--------------------")
        
        # Clean the response to extract the JSON part
        cleaned_response = raw_response_text.strip().replace('```json', '').replace('```', '').strip()
        
        analysis = json.loads(cleaned_response)
        
        if all(k in analysis for k in ['momentum_points', 'momentum_sentiment', 'trend_points', 'trend_sentiment', 'summary_points']):
            return analysis
        else:
            logging.error("Gemini response was missing required keys.")
            return None

    except json.JSONDecodeError as json_err:
        logging.error(f"Failed to parse Gemini JSON response. Error: {json_err}. Raw text was: '{raw_response_text}'")
        return None
    except Exception as e:
        logging.error(f"Failed to analyze stock with Gemini. Error: {e}", exc_info=True)
        return None