import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';

function Layout({ children, showNavbar = true, showFooter = true }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {showNavbar && <Navbar />}
      
      {/* Main content area */}
      <main className="flex-1">
        {children}
      </main>
      
      {showFooter && <Footer />}
    </div>
  );
}

export default Layout;
