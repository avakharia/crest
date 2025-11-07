# Crest - Intelligent Investment Analysis Platform

Crest is a modern, integrated web application designed to empower investors by providing powerful tools for stock discovery, assessment, and strategic guidance. Built with React, Python (Flask), and a suite of powerful financial data and analysis libraries, Crest offers a seamless experience for making informed investment decisions.

## ✨ Main Features

-   **Stock Screening:** A powerful engine to discover stocks using custom filters.
-   **Detailed Analysis:** In-depth technical analysis powered by TA-Lib and `yfinance`.
-   **SEC Filing Integration:** Access and review recent SEC filings directly within the app.
-   **Dynamic UI:** A responsive and intuitive user interface built with React.
-   **Command-Line & Browser Access:** Use the features through a rich web interface or a fast command-line tool.

---

## 🚀 The Products

Crest is composed of three core products, each designed to serve a distinct purpose in the investment journey.

### 🧭 Scout

Scout is your discovery engine. It actively searches the market to identify promising, hidden opportunities based on a predefined set of filters. The main results table is enriched with AI-powered sentiment analysis to give you an immediate high-level overview.

*   **Description:** A stock screener that accepts filters like Market Cap, Price, and Sector to return a list of matching tickers.
*   **Key Feature:** The results table is enhanced with **Momentum** and **Trend** sentiment indicators, providing a quick assessment of each opportunity.

*(Screenshot placeholder: Replace with an actual screenshot of your Scout page showing the filter bar and the results table with sentiment badges.)*
![Scout Screenshot](https://i.imgur.com/example-scout.png)


### 📏 Gauge

Gauge provides a reliable measurement and assessment of a stock. It serves as the central hub for looking up any specific stock you have in mind.

*   **Description:** A simple, fast search interface. As you type a ticker or company name, Gauge provides real-time suggestions.
*   **Key Feature:** Selecting a stock seamlessly navigates you to its dedicated, detailed analysis page.

*(Screenshot placeholder: Replace with an actual screenshot of your Gauge page showing the search bar and suggestions dropdown.)*
![Gauge Screenshot](https://i.imgur.com/example-gauge.png)


### 🧭 Steer

Steer is your strategic command center. It provides deep, actionable guidance and direction for specific investment choices based on your chosen time horizon.

*   **Description:** Enter one or more tickers, select your time horizon, and get a detailed, multi-tab analysis for each stock.
*   **Key Features:**
    *   **Technical Analysis Cards:** In-depth analysis of Trend, Momentum, Volatility, and Volume powered by the TA-Lib library.
    *   **Signal Trend:** A historical look at buy/sell/neutral signals over the last 10 days.
    *   **SEC Filings:** A paginated view of the latest SEC filings with summaries.

*(Screenshot placeholder: Replace with an actual screenshot of your Steer page showing the tabs for different tickers and the analysis cards.)*
![Steer Screenshot](https://i.imgur.com/example-steer.png)

---

## 🛠️ Technology Stack

-   **Frontend:** React, React Router, Axios
-   **Backend:** Python 3, Flask
-   **Financial Data:** `yfinance`, `finvizfinance`
-   **Technical Analysis:** `TA-Lib`
-   **SEC Filings:** `sec-api`
-   **AI Analysis:** Google Gemini (`google-generativeai`)
-   **Environment Management:** `python-dotenv`

---

## ⚙️ Configuration & Installation

Follow these steps to set up and run the Crest application on your local machine.

### Prerequisites

-   [Git](https://git-scm.com/)
-   [Node.js](https://nodejs.org/en/) (v16 or later)
-   [Python](https://www.python.org/) (v3.10 or later)
-   **TA-Lib C Library:** This is a crucial prerequisite for the Python `TA-Lib` wrapper.
    -   **macOS:** Install via Homebrew: `brew install ta-lib`
    -   **Linux (Ubuntu/Debian):** Download the source from [ta-lib.org](http://ta-lib.org/hdr_dw.html), extract it, and run `./configure`, `make`, `sudo make install`.
    -   **Windows:** Download the unofficial `.whl` file for your system from [here](https://www.lfd.uci.edu/~gohlke/pythonlibs/#ta-lib) and install it with `pip install Name_Of_The_File.whl`.

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd crest-app
```

### 2. Backend Setup
Navigate to the backend directory and set up the Python environment.

```bash
cd backend
```

#### a. Create and Activate Virtual Environment

This step is crucial to isolate project dependencies.

```bash
On macOS / Linux:
python3 -m venv venv
source venv/bin/activate
```

On Windows:

```bash
python -m venv venv
venv\Scripts\activate
Your terminal prompt should now start with (venv).
```

#### b. Install Python Dependencies

Use the python -m pip command to ensure packages are installed inside the virtual environment.

```bash
python -m pip install -r requirements.txt
c. Set Up Environment Variables
````

You need to provide API keys for the Gemini and SEC Filing services.

1. Create a file named .env in the backend/ directory.
2. Copy the contents of the example below into your new .env file.
3. Replace the placeholder values with your actual API keys.

.env
```bash
# Get your key from Google AI Studio
GEMINI_API_KEY="YOUR_GOOGLE_GEMINI_API_KEY"

# Get your free key from sec-api.io
SEC_API_KEY="YOUR_SEC_API_KEY"
```
*Security Note*: The .env file should never be committed to version control. Ensure your .gitignore file includes a line for .env.

### 3. Frontend Setup

In a new terminal window, navigate to the frontend directory.

```bash
cd frontend
```

Install Node.js Dependencies

```bash
npm install
```

## ▶️ Running the Application

Crest can be run as a full web application or as a command-line tool for the Scout feature.

### Running the Full Web Application (Browser)
You need to have two terminals open simultaneously.

1. Start the Backend Server

- In your first terminal, navigate to the backend/ directory.
- Make sure your virtual environment is activated ((venv) is visible).
- Run the Flask application:
```bash
python -m app.main
```
- The backend will start and listen on http://localhost:5001.

2. Start the Frontend Server

- In your second terminal, navigate to the frontend/ directory.
- Run the React development server:
```bash
npm start
```
- Your default web browser will automatically open to http://localhost:3000. You can now use the full Crest application.

## Running the Scout CLI (Command Line)
The original Scout stock screening feature can be run directly from the command line.

- Navigate to the backend/ directory.
- Activate your virtual environment: source venv/bin/activate.
- Run the cli.py script with your desired filter arguments.

Example Command:
```bash
python cli.py --sector "Technology" --analyst_rec "Strong Buy" --price "Over $50"
```

To see all available filter options, use the help flag:
```bash
python cli.py -h
```