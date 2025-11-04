import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css'; // Imports the global stylesheet
import App from './App';

// Find the root element in your public/index.html
const rootElement = document.getElementById('root');
const root = ReactDOM.createRoot(rootElement);

// Render the main App component inside the root element
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);