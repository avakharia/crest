import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './Steer.css'; // Reuse styles

const FilingsList = ({ ticker }) => {
    const [filings, setFilings] = useState([]);
    const [page, setPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [canLoadMore, setCanLoadMore] = useState(true); // To hide button when no more results

    const fetchFilings = useCallback(async (pageNum) => {
        setIsLoading(true);
        try {
            const response = await axios.get(`http://localhost:5001/api/filings/${ticker}`, {
                params: { page: pageNum }
            });
            const newFilings = response.data || [];
            
            setFilings(prev => pageNum === 1 ? newFilings : [...prev, ...newFilings]);

            if (newFilings.length < 6) {
                setCanLoadMore(false);
            }
        } catch (error) {
            console.error("Failed to fetch SEC filings:", error);
            setCanLoadMore(false);
        } finally {
            setIsLoading(false);
        }
    }, [ticker]); // The dependency of useCallback itself is 'ticker'

    // Initial fetch when the component mounts or the ticker changes
    useEffect(() => {
        setFilings([]);
        setPage(1);
        setCanLoadMore(true);
        // Call the stable, memoized version of the function
        fetchFilings(1);
        // 3. THE FIX: Add 'fetchFilings' to the dependency array.
        // This is now safe and satisfies the linter.
    }, [ticker, fetchFilings]);

    const handleLoadMore = () => {
        const nextPage = page + 1;
        setPage(nextPage);
        fetchFilings(nextPage);
    };

    return (
        <div className="filings-list-container">
            {filings.map(filing => (
                <div className="filing-item" key={filing.accession_number}>
                    <div className="filing-header">
                        <h4>{filing.form}</h4>
                        <span>{filing.filing_date}</span>
                    </div>
                    <p className="filing-summary">{filing.summary}</p>
                    <a href={filing.file_url} target="_blank" rel="noopener noreferrer">
                        View Full Filing
                    </a>
                </div>
            ))}
            
            {isLoading && <div className="loader small-loader"></div>}

            {canLoadMore && !isLoading && filings.length > 0 && (
                <div className="load-more-container">
                    <button onClick={handleLoadMore} className="load-more-button">
                        Load More Filings
                    </button>
                </div>
            )}

            {!canLoadMore && filings.length > 0 && (
                 <p className="end-of-results">End of results.</p>
            )}

            {!isLoading && filings.length === 0 && (
                <p>No recent SEC filings found.</p>
            )}
        </div>
    );
};

export default FilingsList;