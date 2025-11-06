import React, { createContext, useContext, useState } from 'react';

// 1. Create the context
const StockCacheContext = createContext();

// 2. Create a provider component that will hold the state
export const StockCacheProvider = ({ children }) => {
    const [cachedResults, setCachedResults] = useState([]);

    return (
        <StockCacheContext.Provider value={{ cachedResults, setCachedResults }}>
            {children}
        </StockCacheContext.Provider>
    );
};

// 3. Create a custom hook for easy access to the context
export const useStockCache = () => {
    return useContext(StockCacheContext);
};