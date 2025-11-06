import React from 'react';
import './AnalysisCard.css';

// Helper function to get a class for sentiment badges
const getSentimentClass = (sentiment) => {
    if (!sentiment) return '';
    const sentimentLower = sentiment.toLowerCase();
    return `sentiment-${sentimentLower}`;
};

const AnalysisCard = ({ title, sentiment, points }) => {
    // Render the card with a message if there are no points, which is better than rendering nothing.
    if (!points || points.length === 0) {
        return (
            <div className="analysis-card">
                <div className="card-header">
                    <h3>{title}</h3>
                    {sentiment && (
                        <span className={`sentiment-badge ${getSentimentClass(sentiment)}`}>
                            {sentiment}
                        </span>
                    )}
                </div>
                <p className="no-points-message">No specific analysis points are available.</p>
            </div>
        );
    }

    return (
        <div className="analysis-card">
            <div className="card-header">
                <h3>{title}</h3>
                {sentiment && (
                    <span className={`sentiment-badge ${getSentimentClass(sentiment)}`}>
                        {sentiment}
                    </span>
                )}
            </div>
            <ul>
                {points.map((point, index) => (
                    <li key={index}>{point}</li>
                ))}
            </ul>
        </div>
    );
};

export default AnalysisCard;