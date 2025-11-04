import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import Scout from './components/Scout';
import Gauge from './components/Gauge';
import Steer from './components/Steer';
import StockPage from './components/StockPage'; // 1. Import the new component
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Header />
        <main className="container">
          <Routes>
            <Route path="/" element={<Scout />} />
            <Route path="/scout" element={<Scout />} />
            <Route path="/gauge" element={<Gauge />} />
            <Route path="/steer" element={<Steer />} />
            {/* 2. Add the new dynamic route for the stock page */}
            <Route path="/stock/:ticker" element={<StockPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;