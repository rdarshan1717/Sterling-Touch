import { Link, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import './Navbar.css'
import logo from '../assets/logo.png'

const Navbar = ({ user, logout, cartCount }) => {
  const [isScrolled, setIsScrolled] = useState(false)
  const location = useLocation()

  const isCheckoutRoute = ['/checkout', '/payment', '/order-success'].includes(location.pathname)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header className={`mia-header ${isScrolled ? 'scrolled' : ''}`}>
      <div className="header-container">
        {/* Left Side Links */}
        {!isCheckoutRoute && (
          <nav className="nav-links left">
            <Link to="/" className="nav-link">Shop</Link>
            <Link to="/orders" className="nav-link">My Order</Link>
          </nav>
        )}

        {/* Centered Logo */}
        <div className="header-center">
          <Link to="/" className="mia-logo">
            <img src={logo} alt="Sterling Touch Logo" className="logo-img" />
            <span className="logo-text">Sterling Touch</span>
          </Link>
        </div>

        {/* Right Side Tools */}
        {!isCheckoutRoute && (
          <div className="header-right">
            <div className="header-icons">
              {user && user.isAdmin && (
                <Link to="/admin/dashboard" className="nav-link admin-link">Admin</Link>
              )}

              <Link to="/cart" className="icon-btn" title="Your Cart">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4H6z M3 6h18 M16 10a4 4 0 01-8 0" />
                </svg>
                {cartCount > 0 && <span className="icon-badge">{cartCount}</span>}
              </Link>

              {user ? (
                <div className="user-profile-circle" title={user.name}>
                  <span className="user-initial">{user.name.charAt(0).toUpperCase()}</span>
                  <div className="user-dropdown-top">
                    <div className="dropdown-info">
                      <p className="u-name">{user.name}</p>
                      {user.isAdmin && <span className="admin-status">Administrator</span>}
                    </div>
                    <Link to="/orders" className="dropdown-link">My Orders</Link>

                    <button onClick={logout} className="logout-btn">Log Out</button>
                  </div>
                </div>
              ) : (
                <Link to="/login" className="user-circle-btn" title="Login">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

export default Navbar
