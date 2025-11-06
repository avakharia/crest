import React, { useState, useMemo } from 'react'; // 1. Import useMemo
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useStockCache } from '../context/StockCacheContext';
import './Scout.css';
import {
    formatMarketCap, formatCurrency, formatDecimal,
    formatNumberWithCommas, formatPercentage
} from '../utils/formatters';

const filterOptions = {
  "Market Cap.": ["Any", "Mid ($2bln to $10bln)", "+Large (over $10bln)", "+Small (over $300mln)"],
  "Price": ["Any", "Under $10", "Under $20", "Over $50"],
  "Sector": ["Any", "Technology", "Healthcare", "Financial", "Energy", "Industrials"],
  "Analyst Recom.": ["Any", "Strong Buy (1)", "Buy or better", "Buy", "Hold or better", "Hold", "Hold or worse", "Sell", "Sell or worse", "Strong Sell (5)"],
};

// Helper function to get the color class for percentage values
const getColorClass = (value) => {
    if (!value || value === 'N/A') return '';
    const numericValue = parseFloat(String(value).replace('%', ''));
    if (isNaN(numericValue)) return '';
    return numericValue < 0 ? 'negative' : 'positive';
};

const getSentimentClass = (sentiment) => {
    if (!sentiment) return '';
    const sentimentLower = sentiment.toLowerCase();
    console.log(sentimentLower)
    return `sentiment-${sentimentLower}`; // e.g., 'sentiment-good'
};

function Scout() {
    const [filters, setFilters] = useState({
        "Market Cap.": "Any",
        "Price": "Any",
        "Sector": "Any",
        "Analyst Recom.": "Any"
    });
    const [results, setResults] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const { setCachedResults } = useStockCache(); // Get the function to update the cache

    const [sortConfig, setSortConfig] = useState({ key: 'Market Cap', direction: 'descending' });

    // 3. Memoize the sorting logic for performance
    const sortedResults = useMemo(() => {
        let sortableItems = [...results];
        if (sortConfig !== null) {
            sortableItems.sort((a, b) => {
                const aValue = a[sortConfig.key];
                const bValue = b[sortConfig.key];

                // Helper to parse values that might be strings ('5.5%', '1.2B', etc.)
                const parseSortableValue = (val) => {
                    if (val === null || val === undefined || val === 'N/A' || val === '-') return -Infinity;
                    const stringVal = String(val).replace(/[$,%]/g, '');
                    const lastChar = stringVal.slice(-1).toUpperCase();
                    
                    let numericVal = parseFloat(stringVal);
                    if (lastChar === 'M') numericVal *= 1e6;
                    if (lastChar === 'B') numericVal *= 1e9;
                    if (lastChar === 'T') numericVal *= 1e12;
                    
                    return numericVal;
                };

                const valA = parseSortableValue(aValue);
                const valB = parseSortableValue(bValue);

                if (valA < valB) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (valA > valB) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableItems;
    }, [results, sortConfig]);

    // 4. Function to handle header clicks and update sort configuration
    const requestSort = (key) => {
        let direction = 'ascending';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const runSearch = async () => {
        setIsLoading(true);
        setError('');
        setResults([]); // Clear previous results immediately
        setCachedResults([]); // Clear the cache on a new search

        const activeFilters = Object.fromEntries(
            Object.entries(filters).filter(([_, value]) => value !== 'Any')
        );
        
        if (Object.keys(activeFilters).length === 0) {
            setError("Please select at least one filter to begin a search.");
            setIsLoading(false);
            return;
        }

        try {
            const response = await axios.get('http://localhost:5001/api/scout', { params: activeFilters });
            const data = response.data || [];
            setResults(data);
            setCachedResults(data); // <<< POPULATE THE CACHE
            if (data.length === 0) {
                 setError("No stocks found matching your criteria.");
            }
        } catch (err) {
            setError('Failed to fetch results. Ensure the backend server is running and reachable.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="scout-container">
            <h1>Scout</h1>
            <p>Actively searches and identifies promising, hidden investment opportunities.</p>
            
            <div className="step-wrapper">
                {/* Filter bar is always visible at the top */}
                <div className="filter-bar">
                    {Object.keys(filterOptions).map(filterName => (
                        <div className="filter-group" key={filterName}>
                            <label>{filterName}</label>
                            <select name={filterName} value={filters[filterName]} onChange={handleFilterChange}>
                                {filterOptions[filterName].map(option => <option key={option} value={option}>{option}</option>)}
                            </select>
                        </div>
                    ))}
                    <button onClick={runSearch} disabled={isLoading}>
                        {isLoading ? 'Searching...' : "I'm feeling lucky!"}
                    </button>
                </div>
                
                {/* This section conditionally renders the loading state, errors, or the results table */}
                <div className="results-area">
                    {isLoading && <div className="loader" style={{margin: '3rem auto'}}></div>}
                    {error && !isLoading && <p className="error" style={{marginTop: '2rem'}}>{error}</p>}
                    
                    {sortedResults.length > 0 && !isLoading && (
                        <div className="results-content" style={{marginTop: '2rem'}}>
                            <div className="results-header">
                                <h3>Screening Results ({sortedResults.length} found)</h3>
                            </div>
                            <div className="table-container">
                                <table className="results-table">
                                    <thead>
                                        {/* 7. Table headers are now clickable buttons for sorting */}
                                        <tr>
                                            {/* Helper to render header with sort indicator */}
                                            {['Ticker', 'Company', 'Market Cap', 'Price', 'Change %', 'Momentum Sentiment', 'Trend Sentiment', 'Target Price', 'P/E', 'RSI', 'Volume', 'Avg Volume', 'Insider Own', 'Inst Own', 'Perf 1M', 'Perf 3M', 'Perf YTD', 'Perf 1Y', 'Perf 5Y'].map((colName) => (
                                                <th key={colName} onClick={() => requestSort(colName)} className="sortable-header">
                                                    {colName}
                                                    {sortConfig.key === colName && (
                                                        <span className="sort-indicator">
                                                            {sortConfig.direction === 'ascending' ? ' ▲' : ' ▼'}
                                                        </span>
                                                    )}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sortedResults.map((stock) => (
                                            <tr key={stock.Ticker}>
                                                <td><Link to={`/stock/${stock.Ticker}`}>{stock.Ticker}</Link></td>
                                                <td>{stock.Company}</td>
                                                <td>{formatMarketCap(stock['Market Cap'])}</td>
                                                <td>{formatCurrency(stock.Price)}</td>
                                                {/* 8. Apply conditional coloring class */}
                                                <td className={getColorClass(stock['Change %'])}>{formatPercentage(stock['Change %'])}</td>
                                                <td><span className={`sentiment-badge ${getSentimentClass(stock['momentum_sentiment'])}`}>{stock['momentum_sentiment']}</span></td>
                                                <td><span className={`sentiment-badge ${getSentimentClass(stock['trend_sentiment'])}`}>{stock['trend_sentiment']}</span></td>
                                                <td>{formatCurrency(stock['Target Price'])}</td>
                                                <td>{formatDecimal(stock['P/E'])}</td>
                                                <td>{formatDecimal(stock.RSI)}</td>
                                                <td>{formatNumberWithCommas(stock.Volume)}</td>
                                                <td>{formatNumberWithCommas(stock['Avg Volume'])}</td>
                                                <td className={getColorClass(stock['Insider Own'])}>{formatPercentage(stock['Insider Own'])}</td>
                                                <td className={getColorClass(stock['Inst Own'])}>{formatPercentage(stock['Inst Own'])}</td>
                                                <td className={getColorClass(stock['Perf 1M'])}>{formatPercentage(stock['Perf 1M'])}</td>
                                                <td className={getColorClass(stock['Perf 3M'])}>{formatPercentage(stock['Perf 3M'])}</td>
                                                <td className={getColorClass(stock['Perf YTD'])}>{formatPercentage(stock['Perf YTD'])}</td>
                                                <td className={getColorClass(stock['Perf 1Y'])}>{formatPercentage(stock['Perf 1Y'])}</td>
                                                <td className={getColorClass(stock['Perf 5Y'])}>{formatPercentage(stock['Perf 5Y'])}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Scout;