import argparse
from app.screener import run_screener

def main():
    """
    Command-line interface for running the Scout stock screener.
    """
    parser = argparse.ArgumentParser(description="Crest Scout: A command-line stock screener using Finviz.")
    
    # Add arguments for each filter
    parser.add_argument('--market_cap', help="Filter by Market Cap (e.g., 'Mega ($200bln and more)')", dest='Market Cap.')
    parser.add_argument('--price', help="Filter by Price (e.g., 'Over $50')", dest='Price')
    parser.add_argument('--sector', help="Filter by Sector (e.g., 'Technology')", dest='Sector')
    parser.add_argument('--analyst_rec', help="Filter by Analyst Recommendation (e.g., 'Strong Buy')", dest='Analyst Recom.')
    
    args = parser.parse_args()
    
    # Create a dictionary of filters from the provided arguments
    # Only include filters that were actually provided by the user
    filters = {key.replace('_', ' '): value for key, value in vars(args).items() if value}
    
    if not filters:
        print("Error: No filters provided. Please use -h for help.")
        return
        
    print(f"Running Scout with filters: {filters}...")
    
    try:
        tickers = run_screener(filters)
        
        if tickers:
            print("\n--- Scout found the following opportunities ---")
            for ticker in tickers:
                print(ticker)
            print(f"\nTotal tickers found: {len(tickers)}")
        else:
            print("\n--- No tickers found matching the specified criteria. ---")
            
    except Exception as e:
        print(f"\nAn error occurred: {e}")

if __name__ == '__main__':
    main()