import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Gauge.css';

function Gauge() {
    const [query, setQuery] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        // Don't search if the query is empty
        if (query.trim() === '') {
            setSuggestions([]);
            return;
        }

        setIsLoading(true);

        // Debounce: Wait 300ms after the user stops typing before making the API call
        const delayDebounceFn = setTimeout(() => {
            axios.get('http://localhost:5001/api/search', { params: { q: query } })
                .then(response => {
                    setSuggestions(response.data);
                })
                .catch(error => {
                    console.error("Error fetching search suggestions:", error);
                    setSuggestions([]);
                })
                .finally(() => {
                    setIsLoading(false);
                });
        }, 300);

        // Cleanup function to cancel the timeout if the user types again
        return () => clearTimeout(delayDebounceFn);
    }, [query]); // This effect runs whenever the 'query' state changes

    const handleSelectSuggestion = (ticker) => {
        // Navigate to the dedicated stock page for the selected ticker
        navigate(`/stock/${ticker}`);
        // Clear the search field and suggestions
        setQuery('');
        setSuggestions([]);
    };

    return (
        <div className="gauge-container">
            <h1>Gauge</h1>
            <p>Get a reliable measurement and assessment of any stock.</p>

            <div className="search-container">
                <input
                    type="text"
                    className="search-input"
                    placeholder="Search for a stock (e.g., AAPL or Apple)"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />

                {/* Display suggestions if there are any */}
                {suggestions.length > 0 && (
                    <ul className="suggestions-list">
                        {suggestions.map((stock) => (
                            <li
                                key={stock.ticker}
                                className="suggestion-item"
                                onClick={() => handleSelectSuggestion(stock.ticker)}
                            >
                                <span className="suggestion-ticker">{stock.ticker}</span>
                                <span className="suggestion-name">{stock.name}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

export default Gauge;