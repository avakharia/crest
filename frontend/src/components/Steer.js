import React, { useState } from 'react';
import axios from 'axios';
import './Steer.css';
import SteerAnalysisCard from './SteerAnalysisCard';
import SignalTrendTable from './SignalTrendTable';
import FilingsList from './FilingsList';
import {
    formatMarketCap,
    formatCurrency,
    formatDecimal,
    formatNumberWithCommas,
    formatPercentage
} from '../utils/formatters';

// A reusable component for the overview grid, exactly as used in StockPage
const StockOverview = ({ data }) => {
    if (!data || data.error) {
        return <p className="error">Could not display overview data for this ticker.</p>;
    }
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
    return <div className="overview-grid">{renderColumn(column1)}{renderColumn(column2)}{renderColumn(column3)}</div>;
};

const getColorClass = (value) => {
    if (!value) return '';
    const numericValue = parseFloat(String(value).replace(/[%,$]/g, ''));
    if (isNaN(numericValue)) return '';
    return numericValue < 0 ? 'negative-text' : 'positive-text';
};

function Steer() {
    const [filters, setFilters] = useState({
        tickers: 'AAPL, MSFT, GOOGL',
        timePeriod: 'Last 1 Year',
        investmentPeriod: 'Long Term'
    });
    const [results, setResults] = useState([]);
    const [activeTickerTab, setActiveTickerTab] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const runSteerAnalysis = async () => {
        setIsLoading(true);
        setError('');
        setResults([]);
        setActiveTickerTab('');

        try {
            const response = await axios.post('http://localhost:5001/api/steer', filters);
            const data = response.data || [];
            setResults(data);
            if (data.length > 0 && !data[0].error) {
                setActiveTickerTab(data[0].Ticker); // Set the first valid ticker as the active tab
            } else if (data.length > 0 && data[0].error) {
                setError(`Could not retrieve data for the first ticker: ${data[0].Ticker}.`);
            } else {
                setError("No data returned for the provided tickers.");
            }
        } catch (err) {
            setError("Failed to fetch Steer analysis. Please check the backend server and ticker symbols.");
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    // Helper function to render the content of the active tab
    const renderActiveTabContent = () => {
        const activeStock = results.find(stock => stock.Ticker === activeTickerTab);

        if (!activeStock) return null;
        
        if (activeStock.error) {
            return <p className="error" style={{padding: '2rem'}}>Could not display data for ticker: {activeStock.Ticker}.</p>;
        }

        // 1. Calculate all necessary price change values
        let priceChange = 0;
        let priceChangePercent = 0;
        if (activeStock.Price && activeStock['Change %']) {
            // Get the raw numeric value for the percentage change
            priceChangePercent = parseFloat(String(activeStock['Change %']).replace('%', ''));
            // Calculate the raw price change
            priceChange = (activeStock.Price * priceChangePercent) / (100 + priceChangePercent);
        }

        // 2. Helper to determine the color class based on the change
        // const changeColorClass = priceChangePercent < 0 ? 'negative-text' : 'positive-text';

        // 3. Format the change values for display
        const formattedPriceChange = `${priceChange >= 0 ? '+' : ''}${priceChange.toFixed(2)}`;
        const formattedChangePercent = `${priceChange >= 0 ? '+' : ''}${priceChangePercent.toFixed(2)}%`;

        // Calculate Target Price difference
        let targetDiff = 0;
        let targetDiffPct = 'N/A';
        if (activeStock['Target Price'] && activeStock.Price) {
            targetDiff = activeStock['Target Price'] - activeStock.Price;
            targetDiffPct = `${(targetDiff / activeStock.Price * 100).toFixed(2)}%`;
        }

        return (
            <div className="steer-tab-content">
                <div className="five-column-header">
                    {/* Column 1: Current Price */}
                    <div className="header-column">
                        <span className="column-title">Current Price</span>
                        <div className="column-value">
                            {formatCurrency(activeStock.Price)}
                            <span className={`price-change-small ${getColorClass(priceChange)}`}>
                                {formattedChangePercent} ({formattedPriceChange})
                            </span>
                        </div>
                    </div>
                    {/* Column 2: Placeholder */}
                    <div className="header-column">
                        <span className="column-title">Placeholder</span>
                        <div className="column-value">-</div>
                    </div>
                    {/* Column 3: Target Price */}
                    <div className="header-column">
                        <span className="column-title">Target Price</span>
                        <div className={`column-value ${getColorClass(targetDiff)}`}>
                            {formatCurrency(activeStock['Target Price'])}
                            <span className="price-change-small">
                                ({targetDiffPct})
                            </span>
                        </div>
                    </div>
                    {/* Column 4: Placeholder */}
                    <div className="header-column">
                        <span className="column-title">Placeholder</span>
                        <div className="column-value">-</div>
                    </div>
                    {/* Column 5: Recommendation */}
                    <div className="header-column">
                        <span className="column-title">Recommendation</span>
                        <div className="column-value">TBD</div>
                    </div>
                </div>

                <StockOverview data={activeStock} />

                <div className="analysis-cards-grid">
                    <SteerAnalysisCard title="Trend Analysis" points={activeStock.trend_analysis_points} />
                    <SteerAnalysisCard title="Momentum Analysis" points={activeStock.momentum_analysis_points} />
                    <SteerAnalysisCard title="Volatility Analysis" points={activeStock.volatility_analysis_points} />
                    <SteerAnalysisCard title="Volume Analysis" points={activeStock.volume_analysis_points} />
                </div>
                
                {/* Signal Trend Table */}
                <div className="single-card-row">
                    <SignalTrendTable trend={activeStock.signal_trend} summary={activeStock.signal_summary} />
                </div>

                {/* SEC Filings list */}
                <div className="single-card-row">
                    <div className="filings-card-container">
                        <div className="filings-header">
                            <h4>Recent SEC Filings</h4>
                        </div>
                        <FilingsList ticker={activeStock.Ticker} />
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="steer-container">
            <h1>Steer</h1>
            <p>Provides guidance and direction for your investment choices.</p>

            <div className="filter-bar">
                <div className="filter-group" style={{ flex: '2 1 300px' }}>
                    <label>Ticker(s)</label>
                    <input type="text" name="tickers" value={filters.tickers} onChange={handleFilterChange} placeholder="e.g., AAPL, MSFT, GOOGL" />
                </div>
                <div className="filter-group">
                    <label>Time Period</label>
                    <select name="timePeriod" value={filters.timePeriod} onChange={handleFilterChange}>
                        <option>Last 1 month</option>
                        <option>Last 6 months</option>
                        <option>Last 1 year</option>
                        <option>Last 5 years</option>
                    </select>
                </div>
                <div className="filter-group">
                    <label>Investment Period</label>
                    <select name="investmentPeriod" value={filters.investmentPeriod} onChange={handleFilterChange}>
                        <option>Short Term</option>
                        <option>Medium Term</option>
                        <option>Long Term</option>
                    </select>
                </div>
                <button onClick={runSteerAnalysis} disabled={isLoading}>
                    {isLoading ? 'Analyzing...' : "Let's Steer"}
                </button>
            </div>

            <div className="steer-results-area">
                {isLoading && <div className="loader" style={{margin: '3rem auto'}}></div>}
                {error && !isLoading && <p className="error">{error}</p>}
                
                {results.length > 0 && !isLoading && (
                    <div className="steer-tabs-container">
                        <div className="tab-buttons">
                            {results.map(stock => (
                                <button key={stock.Ticker} className={`tab-button ${activeTickerTab === stock.Ticker ? 'active' : ''}`} onClick={() => setActiveTickerTab(stock.Ticker)}>
                                    {stock.Ticker}
                                </button>
                            ))}
                        </div>
                        <div className="tab-content">
                            {renderActiveTabContent()}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// Re-include placeholders for completeness
const StockOverviewData = ({ data }) => { /* ... */ };
Steer.defaultProps = { StockOverview: StockOverviewData };

export default Steer;