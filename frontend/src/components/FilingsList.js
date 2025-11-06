import React from 'react';
import './Steer.css'; // Reuse Steer's CSS for tables

const FilingsList = ({ filings }) => {
    if (!filings || filings.length === 0) {
        return <p>No recent SEC filings found for the selected period.</p>;
    }

    return (
        <div className="filings-list-container">
            <table className="filings-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Form</th>
                        <th>Link to Filing</th>
                    </tr>
                </thead>
                <tbody>
                    {filings.map(filing => (
                        <tr key={filing.accession_number}>
                            <td>{filing.filing_date}</td>
                            <td><strong>{filing.form}</strong></td>
                            <td>
                                <a href={filing.file_url} target="_blank" rel="noopener noreferrer">
                                    View Filing
                                </a>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default FilingsList;