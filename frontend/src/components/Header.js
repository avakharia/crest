import React from 'react';
import { NavLink } from 'react-router-dom';
import logo from '../assets/crest-logo.png';
import './Header.css';

function Header() {
  return (
    <header className="app-header">
      <div className="logo-container">
        <img src={logo} alt="Crest App Logo" className="logo-image" />
        <div className="logo-text">Crest</div>
      </div>
      <nav>
        {/* FIX: Use a function for the className prop to handle active state */}
        <NavLink to="/scout" className={({ isActive }) => (isActive ? 'active' : '')}>
          Scout
        </NavLink>
        <NavLink to="/gauge" className={({ isActive }) => (isActive ? 'active' : '')}>
          Gauge
        </NavLink>
        <NavLink to="/steer" className={({ isActive }) => (isActive ? 'active' : '')}>
          Steer
        </NavLink>
      </nav>
    </header>
  );
}

export default Header;