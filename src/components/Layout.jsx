import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';

const Layout = () => {
  return (
    <div className="layout">
      <nav className="navbar">
        <Link to="/" className="logo" aria-label="SigZag home">Sig<span>Zag</span></Link>
        <div className="nav-links">
          <NavLink to="/" end className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Home</NavLink>
          <Link to="/#signals" className="nav-link">Signals &amp; Systems</Link>
          <NavLink to="/communication" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Communication</NavLink>
        </div>
        <Link className="nav-cta" to="/communication/lab?chapter=system">Open lab <span>↗</span></Link>
      </nav>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
