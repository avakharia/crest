import React from 'react';
import './Steer.css'; // We'll add styles to Steer.css

const SteerAnalysisCard = ({ title, points }) => {
    if (!points || points.length === 0) return null;
    return (
        <div className="analysis-card">
            <h4>{title}</h4>
            <div className="separator"></div>
            <ul>
                {points.map((point, index) => <li key={index}>{point}</li>)}
            </ul>
        </div>
    );
};
export default SteerAnalysisCard;