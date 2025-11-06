import React from 'react';
import './Steer.css';

const SignalTrendTable = ({ trend, summary }) => {
    if (!trend || trend.length === 0) return null;

    const getSignalClass = (signal) => `signal-${signal.toLowerCase()}`;

    return (
        <div className="signal-trend-container">
            {/* THE FIX: Title and Summary are now in a flex container */}
            <div className="signal-trend-header">
                <h4>Signal Trend (Last 10 Days)</h4>
                <div className="signal-summary">
                    <span className="signal-summary-buy">{summary.buy_pct} Buy</span>
                    <span className="signal-summary-neutral">{summary.neutral_pct} Neutral</span>
                    <span className="signal-summary-sell">{summary.sell_pct} Sell</span>
                </div>
            </div>
            
            <table className="signal-trend-table">
                <thead>
                    <tr>
                        <th style={{ width: '20%', 'text-align': 'left' }}>Date</th>
                        {/* THE FIX: New columns for Buy/Sell Strength */}
                        <th style={{ width: '30%', 'text-align': 'left' }}>Buy Strength</th>
                        <th style={{ width: '30%', 'text-align': 'left' }}>Sell Strength</th>
                        <th style={{ width: '20%', 'text-align': 'center' }}>Overall Signal</th>
                    </tr>
                </thead>
                <tbody>
                    {trend.slice().reverse().map(item => (
                        <tr key={item.date}>
                            <td style={{ 'text-align': 'left' }}>{item.date}</td>
                            {/* Daily strength bar for 'Buy' */}
                            <td>
                                <div className="strength-bar-container">
                                    <div className="strength-bar buy-bar" style={{ width: item.buy_pct }}>
                                        {item.buy_pct}
                                    </div>
                                </div>
                            </td>
                            {/* Daily strength bar for 'Sell' */}
                            <td>
                                <div className="strength-bar-container">
                                    <div className="strength-bar sell-bar" style={{ width: item.sell_pct }}>
                                        {item.sell_pct}
                                    </div>
                                </div>
                            </td>
                            <td>
                                <span className={`signal-badge ${getSignalClass(item.signal)}`}>
                                    {item.signal}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default SignalTrendTable;