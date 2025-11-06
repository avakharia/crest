import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import './StockPage.css';
import { useStockCache } from '../context/StockCacheContext';
import AnalysisCard from './AnalysisCard';
import FilingsList from './FilingsList';
import {
    formatMarketCap, formatCurrency, formatDecimal,
    formatNumberWithCommas, formatPercentage
} from '../utils/formatters';

// Helper to get sentiment text color class
const getSentimentTextColor = (sentiment) => {
    if (!sentiment) return '';
    const sentimentLower = sentiment.toLowerCase();
    if (sentimentLower === 'good') return 'positive-text';
    if (sentimentLower === 'bad') return 'negative-text';
    return 'neutral-text';
};

// Helper to render summary points with colored numbers
const SummaryPoint = ({ text }) => {
    const parts = text.split(/(-?\d+\.?\d*%?)/g);
    return (
        <li>
            {parts.map((part, index) => {
                const isNumber = /-?\d+\.?\d*%?/.test(part);
                if (isNumber) {
                    const isNegative = part.startsWith('-');
                    return <strong key={index} className={isNegative ? 'negative-text' : 'positive-text'}>{part}</strong>;
                }
                return part;
            })}
        </li>
    );
};

// Component for the three-column overview layout
const OverviewTab = ({ data }) => {
    const column1 = [
        { label: 'Open', value: formatCurrency(data.Open) },
        { label: 'High', value: formatCurrency(data.High) },
        { label: 'Low', value: formatCurrency(data.Low) },
        { label: 'Market Cap', value: formatMarketCap(data['Market Cap']) },
        { label: 'Avg. Volume', value: formatNumberWithCommas(data['Avg Volume']) },
    ];
    const column2 = [
        { label: 'Volume', value: formatNumberWithCommas(data.Volume) },
        { label: 'P/E Ratio', value: formatDecimal(data['P/E']) },
        { label: '52-Wk High', value: formatCurrency(data['52W High']) },
        { label: '52-Wk Low', value: formatCurrency(data['52W Low']) },
        { label: 'EPS (ttm)', value: formatCurrency(data['EPS (ttm)']) },
    ];
    const column3 = [
        { label: 'Beta', value: formatDecimal(data.Beta) },
        { label: 'Shares Outstanding', value: data['Shares Outstanding'] },
        { label: 'Target Price', value: formatCurrency(data['Target Price']) },
        { label: 'RSI', value: formatDecimal(data.RSI) },
        { label: 'Inst. Own', value: formatPercentage(data['Inst Own']) },
    ];

    const renderColumn = (colData) => (
        <div className="overview-column">
            {colData.map(item => (
                <div className="metric-item" key={item.label}>
                    <span className="metric-label">{item.label}</span>
                    <span className="metric-value">{item.value || 'N/A'}</span>
                </div>
            ))}
        </div>
    );

    return (
        <div className="overview-grid">
            {renderColumn(column1)}
            {renderColumn(column2)}
            {renderColumn(column3)}
        </div>
    );
};

function StockPage() {
    const { ticker } = useParams();
    const { cachedResults, setCachedResults } = useStockCache();
    const [stockData, setStockData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('Overview');

    const fetchFreshData = useCallback(async () => {
        setIsLoading(true);
        setError('');
        try {
            const response = await axios.get(`http://localhost:5001/api/stock/${ticker}`);
            if (response.data && !response.data.error) {
                const freshData = { ...response.data, timestamp: Date.now() };
                setStockData(freshData);
                setCachedResults(prevCache => {
                    const index = prevCache.findIndex(item => item.Ticker === ticker.toUpperCase());
                    if (index > -1) {
                        const newCache = [...prevCache];
                        newCache[index] = freshData;
                        return newCache;
                    }
                    return [...prevCache, freshData];
                });
            } else { throw new Error(response.data.error || 'No data returned'); }
        } catch (err) { setError(`Could not find data for ticker "${ticker}".`); } 
        finally { setIsLoading(false); }
    }, [ticker, setCachedResults]);

    useEffect(() => {
        const CACHE_DURATION_MS = 5 * 60 * 1000;
        const cachedData = cachedResults.find(stock => stock.Ticker === ticker.toUpperCase());
        const isStale = cachedData ? (Date.now() - cachedData.timestamp) > CACHE_DURATION_MS : true;
        if (cachedData && !isStale) {
            setStockData(cachedData);
            setIsLoading(false);
        } else {
            fetchFreshData();
        }
    }, [ticker, cachedResults, fetchFreshData]);

    if (isLoading) { return <div className="loader" style={{margin: '5rem auto'}}></div>; }
    if (error) { return <div className="stock-page-container"><p className="error">{error}</p></div>; }
    if (!stockData) { return <div className="stock-page-container"><p className="error">Could not load stock data.</p></div>; }

    // If the code reaches here, we are guaranteed that 'stockData' is a valid object.
    return (
        <div className="stock-page-container">
            <div className="stock-header">
                <div>
                    <h1>{stockData.Company} ({stockData.Ticker})</h1>
                    <div className="stock-price-subheader">
                        <span className="price">{formatCurrency(stockData.Price)}</span>
                        <span className={`change ${parseFloat(String(stockData['Change %']).replace('%','')) < 0 ? 'negative-text' : 'positive-text'}`}>
                            ({stockData['Change %']})
                        </span>
                    </div>
                    <button onClick={fetchFreshData} className="refresh-button">Refresh Cache</button>
                </div>
            </div>

            <div className="summary-section">
                <h3>Summary</h3>
                <div className="sentiments-container">
                    <div>Momentum: <span className={getSentimentTextColor(stockData['momentum_sentiment'])}>{stockData['momentum_sentiment']}</span></div>
                    <div>Trend: <span className={getSentimentTextColor(stockData['trend_sentiment'])}>{stockData['trend_sentiment']}</span></div>
                </div>
                <ul>
                    {stockData['summary_points']?.map((point, index) => (
                        <SummaryPoint key={index} text={point} />
                    ))}
                </ul>
            </div>
            
            <div className="tabs-container">
                <div className="tab-buttons">
                    <button className={`tab-button ${activeTab === 'Overview' ? 'active' : ''}`} onClick={() => setActiveTab('Overview')}>Overview</button>
                    <button className={`tab-button ${activeTab === 'Analysis' ? 'active' : ''}`} onClick={() => setActiveTab('Analysis')}>Analysis</button>
                    <button className={`tab-button ${activeTab === 'Financials' ? 'active' : ''}`} onClick={() => setActiveTab('Financials')}>Financials</button>
                </div>
                <div className="tab-content">
                    {activeTab === 'Overview' && <OverviewTab data={stockData} />}
                    {activeTab === 'Analysis' && (
                        <div className="analysis-tab-content">
                            <div className="analysis-cards-container">
                                <AnalysisCard title="Momentum Analysis" sentiment={stockData['momentum_sentiment']} points={stockData.momentum_points} />
                                <AnalysisCard title="Trend Analysis" sentiment={stockData['trend_sentiment']} points={stockData.trend_points} />
                            </div>
                        </div>
                    )}
                    {activeTab === 'Financials' && (
                        <div className="financials-tab-content">
                            <FilingsList filings={stockData.sec_filings} />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default StockPage;