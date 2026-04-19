import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import API_URL from '../api'
import { motion, AnimatePresence } from 'framer-motion'
import './AdminOrders.css'

const AdminOrders = ({ user }) => {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`${API_URL}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setOrders(response.data)
    } catch (error) {
      console.error('Error fetching orders:', error)
      setError('Failed to fetch orders')
    } finally {
      setLoading(false)
    }
  }

  const updateOrderStatus = async (orderId, newStatus) => {
    setUpdating(true)
    try {
      const token = localStorage.getItem('token')
      await axios.put(`${API_URL}/orders/${orderId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      // Update local state
      setOrders(orders.map(order =>
        order._id === orderId ? { ...order, status: newStatus } : order
      ))

      if (selectedOrder && selectedOrder._id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: newStatus })
      }
    } catch (error) {
      console.error('Error updating order status:', error)
      const errorMsg = error.response?.data?.message || error.message
      alert(`Failed to update order status: ${errorMsg}`)
    } finally {
      setUpdating(false)
    }
  }

  const getStatusColor = (status) => {
    const colors = {
      'Pending': '#f59e0b',
      'Processing': '#3b82f6',
      'Shipped': '#8b5cf6',
      'Delivered': '#10b981',
      'Cancelled': '#ef4444'
    }
    return colors[status] || '#6b7280'
  }

  const filteredOrders = orders.filter(order => {
    const matchesFilter = filter === 'all' || order.status.toLowerCase() === filter.toLowerCase()
    const matchesSearch = order._id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.user?.email?.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesFilter && matchesSearch
  })

  if (!user || !user.isAdmin) {
    return (
      <div className="admin-orders">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You need admin privileges to access this page.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return <div className="loading">Loading orders...</div>
  }

  if (error) {
    return <div className="error">{error}</div>
  }

  return (
    <div className="admin-orders">
      <div className="orders-header">
        <motion.div 
          className="orders-header-top"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <button onClick={() => navigate('/admin/dashboard')} className="btn-back-mia">
            ← Back to Dashboard
          </button>
          <h1>Manage Orders</h1>
        </motion.div>
        
        <motion.div 
          className="orders-controls"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="search-wrapper-mia">
            <span className="search-icon-mia">🔍</span>
            <input
              type="text"
              placeholder="Search by Order ID or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input-mia"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="filter-select-mia"
          >
            <option value="all">All Orders</option>
            <option value="Pending">Waiting</option>
            <option value="Processing">Being Made</option>
            <option value="Shipped">On the Way</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </motion.div>
      </div>

      <div className="orders-stats">
        {[
          { label: 'Total Orders', value: orders.length },
          { label: 'Waiting', value: orders.filter(o => o.status?.toLowerCase() === 'pending').length },
          { label: 'Sent', value: orders.filter(o => o.status?.toLowerCase() === 'shipped').length },
          { label: 'Total Sales', value: `₹${orders.reduce((acc, o) => acc + o.totalPrice, 0).toLocaleString()}` }
        ].map((stat, i) => (
          <motion.div 
            key={i}
            className="stat-item"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.1 }}
          >
            <span className="stat-number">{stat.value}</span>
            <span className="stat-label">{stat.label}</span>
          </motion.div>
        ))}
      </div>

      <motion.div 
        className="orders-table-container"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
      >
        <div className="orders-table">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer Info</th>
                <th>Order Date</th>
                <th>Price</th>
                <th>Status</th>
                <th>Update Order</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence mode='popLayout'>
                {filteredOrders.map((order, index) => (
                  <motion.tr 
                    key={order._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <td>
                      <span className="order-id-mia">#{order._id.slice(-8).toUpperCase()}</span>
                    </td>
                    <td>
                      <div className="customer-info">
                        <span className="customer-name">{order.user?.name || 'Guest User'}</span>
                        <span className="customer-email">{order.user?.email}</span>
                      </div>
                    </td>
                    <td>
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </td>
                    <td>
                      <span className="price-text">₹{order.totalPrice.toLocaleString()}</span>
                    </td>
                    <td>
                      <span className={`status-badge ${order.status.toLowerCase()}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <select
                          value={order.status}
                          onChange={(e) => updateOrderStatus(order._id, e.target.value)}
                          disabled={updating}
                          className="status-select-mia"
                        >
                          <option value="Pending">Waiting</option>
                          <option value="Processing">Being Made</option>
                          <option value="Shipped">On the Way</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="btn-mia-view"
                        >
                          View All Info
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {filteredOrders.length === 0 && (
            <div className="no-users">
              <p>No orders found matching your criteria.</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <motion.div 
            className="modal-content-mia"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>Order Details #{selectedOrder._id.slice(-8).toUpperCase()}</h2>
              <button
                onClick={() => setSelectedOrder(null)}
                className="close-btn"
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="order-details-grid">
                <div className="detail-section">
                  <h3>Customer Information</h3>
                  <p><span className="label">Name:</span> {selectedOrder.user?.name || 'Guest User'}</p>
                  <p><span className="label">Email:</span> {selectedOrder.user?.email}</p>
                  <p><span className="label">Placed on:</span> {new Date(selectedOrder.createdAt).toLocaleString()}</p>
                </div>
                <div className="detail-section">
                  <h3>Shipping Address</h3>
                  <p>{selectedOrder.shippingAddress?.street}</p>
                  <p>{selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} {selectedOrder.shippingAddress?.postalCode}</p>
                  <p>{selectedOrder.shippingAddress?.country}</p>
                </div>
                <div className="detail-section">
                  <h3>Payment Info</h3>
                  <p><span className="label">Payment ID:</span> {selectedOrder.paymentResult?.id || 'Done'}</p>
                  <p><span className="label">Status:</span> {selectedOrder.isPaid ? 'Paid' : 'Not Paid'}</p>
                  <p><span className="label">Total Paid:</span> ₹{selectedOrder.totalPrice.toLocaleString()}</p>
                </div>
              </div>

              <div className="order-items-section">
                <h3>Items Ordered</h3>
                <div className="items-list-mia">
                  {selectedOrder.orderItems.map((item, index) => (
                    <div key={index} className="item-row-mia">
                      <div className="item-image-mia">
                        {item.image ? (
                          <img src={item.image} alt={item.name} />
                        ) : (
                          <span className="placeholder">💎</span>
                        )}
                      </div>
                      <div className="item-details-mia">
                        <div className="item-name-mia">{item.name}</div>
                        <div className="item-info-mia">
                          ₹{item.price.toLocaleString()} × {item.quantity}
                        </div>
                      </div>
                      <div className="item-total-mia">
                        ₹{(item.price * item.quantity).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="order-summary-mia">
                <div className="total-amount-mia">
                  <span className="label">Total Amount</span>
                  <span className="value">₹{selectedOrder.totalPrice.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default AdminOrders