import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';

const Layout = () => {
  return (
    <div className="layout">
      <nav className="navbar">
        <Link to="/" className="logo" aria-label="SigZag home">Sig<span>Zag</span></Link>
        <div className="nav-links">
          <NavLink to="/" end className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Home</NavLink>
          <a href="/#signals" className="nav-link">Signals &amp; Systems</a>
          <NavLink to="/communication" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Communication</NavLink>
          <NavLink to="/antenna" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Antennas</NavLink>
          <NavLink to="/playground" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Playground</NavLink>
        </div>
        <Link className="nav-cta" to="/playground">Create a signal <span>↗</span></Link>
      </nav>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
