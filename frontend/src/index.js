import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { StockCacheProvider } from './context/StockCacheContext'; // 1. Import the provider

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    {/* 2. Wrap the App component */}
    <StockCacheProvider>
      <App />
    </StockCacheProvider>
  </React.StrictMode>
);