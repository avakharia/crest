import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import './StockPage.css'; // We'll create this file for styling
import {
    formatMarketCap, formatCurrency, formatDecimal,
    formatNumberWithCommas, formatPercentage
} from '../utils/formatters';

function StockPage() {
    const { ticker } = useParams(); // Get the ticker from the URL (e.g., 'AAPL')
    const [stockData, setStockData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        // This function runs when the component mounts or the ticker changes
        const fetchStockData = async () => {
            setIsLoading(true);
            setError('');
            try {
                // Make the API call to our new backend endpoint
                const response = await axios.get(`http://localhost:5001/api/stock/${ticker}`);
                setStockData(response.data);
            } catch (err) {
                setError(`Could not find data for ticker "${ticker}". Please check the symbol and try again.`);
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchStockData();
    }, [ticker]); // Re-run this effect if the ticker in the URL changes

    if (isLoading) {
        return <div className="loader"></div>;
    }

    if (error) {
        return (
            <div className="stock-page-container">
                <p className="error">{error}</p>
                <Link to="/" className="back-link">&larr; Back to Scout</Link>
            </div>
        );
    }
    
    return (
        <div className="stock-page-container">
            <div className="stock-header">
                <h1>{stockData.Company} ({stockData.Ticker})</h1>
                <Link to="/" className="back-link">&larr; Back to Scout</Link>
            </div>
            <div className="details-grid">
                {Object.entries(stockData).map(([key, value]) => {
                    // Simple formatting router based on key name
                    let formattedValue = value;
                    if (key === 'Market Cap') formattedValue = formatMarketCap(value);
                    if (key === 'Price' || key === 'Target Price') formattedValue = formatCurrency(value);
                    if (key === 'P/E' || key === 'RSI') formattedValue = formatDecimal(value);
                    if (key === 'Volume' || key === 'Avg Volume') formattedValue = formatNumberWithCommas(value);
                    if (key.includes('%') || key.includes('Perf') || key.includes('Own')) formattedValue = formatPercentage(value);

                    return (
                        <div className="detail-item" key={key}>
                            <span className="detail-key">{key}</span>
                            <span className="detail-value">{formattedValue || 'N/A'}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default StockPage;