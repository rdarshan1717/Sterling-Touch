import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import axios from 'axios'
import API_URL from '../api'
import './AdminDashboard.css'

const AdminDashboard = ({ user }) => {
  const [stats, setStats] = useState({
    products: 0,
    orders: 0,
    revenue: 0,
    lowStock: 0,
    users: 0
  })
  const [orderStats, setOrderStats] = useState({})
  const [recentOrders, setRecentOrders] = useState([])
  const [lowStockProducts, setLowStockProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true)
      const config = {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      }

      const [productsRes, ordersRes, usersRes, lowStockRes] = await Promise.all([
        axios.get(`${API_URL}/products`, config),
        axios.get(`${API_URL}/orders`, config),
        axios.get(`${API_URL}/users/admin/all`, config),
        axios.get(`${API_URL}/products/admin/low-stock`, config)
      ])

      const totalRevenue = ordersRes.data.reduce((acc, order) => {
        if (order.status !== 'Cancelled') return acc + (order.totalPrice || 0)
        return acc
      }, 0)

      // Calculate order status distribution
      const statusCounts = ordersRes.data.reduce((acc, order) => {
        const status = order.status || 'Pending'
        acc[status.toLowerCase()] = (acc[status.toLowerCase()] || 0) + 1
        return acc
      }, {})

      setStats({
        products: productsRes.data.length,
        orders: ordersRes.data.length,
        revenue: totalRevenue,
        lowStock: lowStockRes.data.length,
        users: usersRes.data.length
      })

      setOrderStats(statusCounts)
      setRecentOrders(ordersRes.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)))
      setLowStockProducts(lowStockRes.data)
      setLoading(false)
    } catch (err) {
      console.error('Error fetching admin stats:', err)
      setError('Failed to load dashboard metrics. Re-authenticating...')
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  if (loading) return <div className="loading-screen">Authenticating Admin...</div>
  
  if (user && !user.isAdmin) {
    return (
      <div className="access-denied-screen">
        <h2>Access Restricted</h2>
        <p>Admin access required.</p>
        <Link to="/" className="btn-mia">Return to Home</Link>
      </div>
    )
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <div>
          <h1>Admin Panel</h1>
          <p className="admin-subtitle">Sterling Touch Shop Management</p>
        </div>
        <button onClick={fetchStats} className="refresh-btn">
          <i>↻</i>
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="error-message">
          {error} <button onClick={fetchStats} className="btn-sm">Retry</button>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="stats-grid">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="stat-card"
        >
          <div className="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="21" x2="9" y2="9" />
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.products}</span>
            <span className="stat-label">Total Items</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="stat-card"
        >
          <div className="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4H6z M3 6h18 M16 10a4 4 0 01-8 0" />
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.orders}</span>
            <span className="stat-label">Total Orders</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="stat-card"
        >
          <div className="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-value">₹{Math.round(stats.revenue || 0).toLocaleString()}</span>
            <span className="stat-label">Total Revenue</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="stat-card"
        >
          <div className="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.users}</span>
            <span className="stat-label">Total Customers</span>
          </div>
        </motion.div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-main">
          <motion.div 
            className="dashboard-card"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
          >
            <div className="card-header">
              <h2>Order Status</h2>
            </div>
            <div className="status-grid">
              <div className="status-item">
                <span className="status-num">{orderStats.pending || 0}</span>
                <span className="status-label">Waiting</span>
              </div>
              <div className="status-item">
                <span className="status-num">{orderStats.processing || 0}</span>
                <span className="status-label">Being Made</span>
              </div>
              <div className="status-item">
                <span className="status-num">{orderStats.shipped || 0}</span>
                <span className="status-label">On the Way</span>
              </div>
              <div className="status-item">
                <span className="status-num">{orderStats.delivered || 0}</span>
                <span className="status-label">Delivered</span>
              </div>
              <div className="status-item">
                <span className="status-num">{orderStats.cancelled || 0}</span>
                <span className="status-label">Cancelled</span>
              </div>
            </div>
          </motion.div>

          <motion.div 
            className="dashboard-card recent-orders-card"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
          >
            <div className="card-header">
              <h2>Recent Orders</h2>
              <Link to="/admin/orders" className="view-link-mia">View All →</Link>
            </div>
            <div className="recent-orders-list">
              <AnimatePresence>
                {recentOrders.length > 0 ? (
                  recentOrders.slice(0, 5).map((order) => (
                    <motion.div 
                      key={order._id}
                      className="order-payout-item"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                    >
                      <div className="order-meta">
                        <span className="order-id">#{order._id.slice(-8).toUpperCase()}</span>
                        <span className="order-date">{new Date(order.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="order-amount">
                        <span className="order-amount-text">₹{order.totalPrice?.toLocaleString()}</span>
                      </div>
                      <span className={`order-status-badge ${(order.status || 'pending').toLowerCase()}`}>
                        {order.status || 'Pending'}
                      </span>
                    </motion.div>
                  ))
                ) : (
                  <div className="empty-state-mia">No new orders yet...</div>
                )}
              </AnimatePresence>
            </div>
            <div className="view-all-container">
              <Link to="/admin/orders" className="view-link-mia">View All Orders</Link>
            </div>
          </motion.div>
        </div>

        <div className="dashboard-sidebar">
          <motion.div 
            className="dashboard-card"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
          >
            <div className="card-header">
              <h2>Low Stock Warning</h2>
            </div>
            <div className="stock-alerts">
              {lowStockProducts.length > 0 ? (
                lowStockProducts.slice(0, 4).map(product => (
                  <div key={product._id} className="stock-alert-item">
                    <div className="alert-info">
                      <h4>{product.name}</h4>
                      <p>Running Out</p>
                    </div>
                    <div className="alert-count">{product.countInStock} left</div>
                  </div>
                ))
              ) : (
                <div className="empty-state-mia">All items are in stock.</div>
              )}
              <div className="view-all-container">
                <Link to="/admin/products" className="btn-mia-outline">Check Stock</Link>
              </div>
            </div>
          </motion.div>

          <motion.div 
            className="dashboard-card"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7 }}
            style={{ marginTop: '30px' }}
          >
            <div className="card-header">
              <h2>Quick Tasks</h2>
            </div>
            <div className="action-buttons-grid">
              <Link to="/admin/add-product" className="action-card-premium">
                <div className="action-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </div>
                <span>Add New Item</span>
                <i className="action-arrow">→</i>
              </Link>
              
              <Link to="/admin/products" className="action-card-premium">
                <div className="action-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4v14h14v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </div>
                <span>Manage Items</span>
                <i className="action-arrow">→</i>
              </Link>
              
              <Link to="/admin/categories" className="action-card-premium">
                <div className="action-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 7h16M4 12h16M4 17h16" />
                  </svg>
                </div>
                <span>Manage Categories</span>
                <i className="action-arrow">→</i>
              </Link>
              
              <Link to="/admin/users" className="action-card-premium">
                <div className="action-card-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </div>
                <span>Customer List</span>
                <i className="action-arrow">→</i>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
