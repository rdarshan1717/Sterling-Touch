import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import axios from 'axios'
import API_URL from '../api'
import './Orders.css'

const Orders = ({ user }) => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user) {
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)
        
        try {
          const savedPassword = localStorage.getItem('userPassword')
          if (savedPassword) {
            const loginResponse = await axios.post(`${API_URL}/users/login`, {
              email: user.email,
              password: savedPassword
            })
            
            if (loginResponse.data && loginResponse.data.token) {
              localStorage.setItem('token', loginResponse.data.token)
            }
          }
        } catch (loginError) {
          console.log('Could not refresh token:', loginError)
        }

        const token = localStorage.getItem('token')
        if (!token) {
          setError('No authentication token found')
          setLoading(false)
          return
        }

        const timestamp = new Date().getTime()
        const response = await axios.get(`${API_URL}/orders/my-orders?t=${timestamp}`, {
          headers: {
            Authorization: `Bearer ${token}`
          },
          withCredentials: true
        })
        
        setOrders(response.data || [])
      } catch (error) {
        console.error('Error fetching orders:', error)
        setError(error.response?.data?.message || 'Failed to fetch orders')
      } finally {
        setLoading(false)
      }
    }

    fetchOrders()
  }, [user])

  const getStatusInfo = (status) => {
    const statusLower = status?.toLowerCase()
    const statusMap = {
      pending: { label: 'Order Placed', color: '#eab308' },
      processing: { label: 'Processing', color: '#6366f1' },
      shipped: { label: 'Shipped', color: '#0ea5e9' },
      delivered: { label: 'Delivered', color: '#10b981' },
      cancelled: { label: 'Cancelled', color: '#ef4444' },
      confirmed: { label: 'Confirmed', color: '#10b981' },
      placed: { label: 'Order Placed', color: '#eab308' }
    }
    return statusMap[statusLower] || { label: status || 'Unknown', color: '#64748b' }
  }

  const formatDate = (dateString) => {
    if (!dateString) return ''
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (!user) {
    return (
      <div className="orders-page-premium container">
        <div className="orders-empty-state fade-in-up">
          <div className="empty-icon">🔒</div>
          <h2>Join the Circle</h2>
          <p>Please log in to view your order history.</p>
          <Link to="/login" className="btn btn-gold btn-lg">Login Now</Link>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="orders-page-premium container">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Gathering your order history...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="orders-page-premium container">
      <div className="orders-header-mia fade-in-up">
        <h1 className="mia-title">My Orders</h1>
        {orders.length > 0 && <p className="item-count-sub">{orders.length} orders in history</p>}
      </div>

      {orders.length === 0 ? (
        <div className="orders-empty-state fade-in-up">
          <div className="empty-icon">📋</div>
          <h2>No orders yet</h2>
          <p>Your journey with us hasn't started yet. Let's find something brilliant.</p>
          <Link to="/" className="btn btn-gold btn-lg">Start Shopping</Link>
        </div>
      ) : (
        <div className="orders-list-mia">
          {orders.map((order, index) => {
            const statusInfo = getStatusInfo(order.status)
            const orderItems = order.orderItems || []
            const orderId = order._id || order.id
            
            return (
              <motion.div 
                key={orderId} 
                className="order-card-mia"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <div className="order-main-info">
                  <div className="order-id-section">
                    <span className="order-id-label">Order</span>
                    <h3 className="order-id-value">#{orderId.slice(-8).toUpperCase()}</h3>
                    <p className="order-date-mia">Placed on {formatDate(order.createdAt || order.date)}</p>
                  </div>
                  
                  <div className="order-status-section">
                    <span 
                      className="status-pill-mia" 
                      style={{ borderLeft: `4px solid ${statusInfo.color}`, color: statusInfo.color }}
                    >
                      {statusInfo.label}
                    </span>
                  </div>
                </div>

                <div className="order-details-preview">
                  <div className="preview-left">
                    <div className="order-item-previews">
                      {orderItems.slice(0, 3).map((item, i) => {
                        const product = item.product || {};
                        const productImage = product.images?.[0] || product.image || item.image;
                        const productName = product.name || item.name || 'Jewelry Item';
                        
                        return (
                          <div key={i} className="mini-item-box" title={productName}>
                            {productImage ? (
                              <img src={productImage} alt={productName} />
                            ) : (
                              <div className="mini-placeholder">💎</div>
                            )}
                          </div>
                        );
                      })}
                      {orderItems.length > 3 && (
                        <div className="more-items-count">+{orderItems.length - 3} more</div>
                      )}
                    </div>
                    
                    {orderItems.length > 0 && (
                      <div className="order-items-text-preview">
                        <p className="primary-item-name">
                          {orderItems[0].product?.name || orderItems[0].name || 'Premium Jewelry Piece'}
                        </p>
                        {orderItems.length > 1 && (
                          <p className="other-items-count">and {orderItems.length - 1} other items</p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="order-summary-mia">
                    <div className="summary-data">
                      <span className="label">Total Amount</span>
                      <span className="value">₹{(order.totalPrice || order.total || 0).toLocaleString()}</span>
                    </div>
                    <div className="summary-data">
                      <span className="label">Status</span>
                      <span className="value" style={{ color: statusInfo.color }}>{statusInfo.label}</span>
                    </div>
                  </div>
                </div>

                <div className="order-footer-mia">
                  <div className="shipping-info-short">
                    {order.shippingAddress && (
                      <span>Shipping to: {order.shippingAddress.city}, {order.shippingAddress.country}</span>
                    )}
                  </div>
                  <button 
                    onClick={() => setSelectedOrder(order)} 
                    className="btn-view-details"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    View Details <span>→</span>
                  </button>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
      {/* Order Details Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="order-modal-overlay" onClick={() => setSelectedOrder(null)}>
            <motion.div 
              className="order-modal-content"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header-mia">
                <div className="header-left">
                  <span className="modal-label">Order Details</span>
                  <h2 className="modal-order-id">#{selectedOrder._id.slice(-8).toUpperCase()}</h2>
                </div>
                <button className="close-modal-mia" onClick={() => setSelectedOrder(null)}>×</button>
              </div>

              <div className="modal-body-mia">
                <div className="detail-grid-mia">
                  <div className="grid-section">
                    <h4>Shipping Address</h4>
                    <p className="address-text">
                      {selectedOrder.shippingAddress?.street}<br />
                      {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state}<br />
                      {selectedOrder.shippingAddress?.postalCode}, {selectedOrder.shippingAddress?.country}
                    </p>
                  </div>
                  <div className="grid-section">
                    <h4>Payment Information</h4>
                    <p className="payment-text">
                      Method: <span className="highlight-text">{selectedOrder.paymentMethod}</span><br />
                      Status: <span className="highlight-text">{selectedOrder.isPaid ? 'Paid' : 'Processing'}</span><br />
                      Date: <span className="highlight-text">{formatDate(selectedOrder.createdAt)}</span>
                    </p>
                  </div>
                </div>

                <div className="modal-items-section">
                  <h4>Items Ordered</h4>
                  <div className="modal-items-list">
                    {selectedOrder.orderItems.map((item, idx) => (
                      <div key={idx} className="modal-item-row">
                        <div className="modal-item-img">
                          <img src={item.image} alt={item.name} />
                        </div>
                        <div className="modal-item-info">
                          <p className="modal-item-name">{item.name}</p>
                          <p className="modal-item-meta">Qty: {item.quantity} × ₹{item.price.toLocaleString()}</p>
                        </div>
                        <div className="modal-item-total">
                          ₹{(item.price * item.quantity).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="modal-summary-section">
                  <div className="summary-row total">
                    <span>Final Amount Paid</span>
                    <span>₹{selectedOrder.totalPrice.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="modal-footer-mia">
                <p className="footer-note-mia">Thank you for choosing Sterling Touch. Your elegance is our pride.</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default Orders
