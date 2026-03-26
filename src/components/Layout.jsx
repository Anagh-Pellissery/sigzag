import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';

const Layout = () => {
  return (
    <div className="layout">
      <nav className="navbar">
        <div className="logo">SignalsVis</div>
        <div className="nav-links">
          <NavLink to="/" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Home</NavLink>
          <NavLink to="/convolution" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Convolution</NavLink>
          <NavLink to="/fourier-series" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Fourier Series</NavLink>
          <NavLink to="/fourier" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Fourier Transform</NavLink>
          <NavLink to="/laplace" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Laplace</NavLink>
          <NavLink to="/ztransform" className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>Z-Transform</NavLink>
        </div>
      </nav>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
