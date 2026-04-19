import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import API_URL from '../api'
import { motion, AnimatePresence } from 'framer-motion'
import './StockManagement.css'

const StockManagement = ({ user }) => {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filterStatus, setFilterStatus] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [updateValues, setUpdateValues] = useState({})

  useEffect(() => {
    fetchProducts()
  }, [])

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`${API_URL}/products`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setProducts(response.data)
      // Initialize update values
      const initialValues = {}
      response.data.forEach(p => {
        initialValues[p._id] = p.stock
      })
      setUpdateValues(initialValues)
    } catch (error) {
      console.error('Error fetching products:', error)
      setError('Failed to load stock data')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStock = async (productId) => {
    const newStock = updateValues[productId]
    if (newStock === undefined || isNaN(newStock) || newStock < 0) return

    setUpdatingId(productId)
    try {
      const token = localStorage.getItem('token')
      await axios.put(`${API_URL}/products/${productId}/stock`,
        { stock: Number(newStock) },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      setProducts(products.map(p => 
        p._id === productId ? { ...p, stock: Number(newStock) } : p
      ))
      
      alert('Stock updated successfully')
    } catch (error) {
      console.error('Error updating stock:', error)
      alert('Failed to update stock')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleInputChange = (productId, value) => {
    setUpdateValues(prev => ({ ...prev, [productId]: value }))
  }

  const getStockStatus = (stock) => {
    if (stock === 0) return { label: 'No Stock', class: 'out-of-stock' }
    if (stock <= 5) return { label: 'Very Low', class: 'low-stock' }
    if (stock <= 10) return { label: 'Low', class: 'medium-stock' }
    return { label: 'Available', class: 'in-stock' }
  }

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        product._id.toLowerCase().includes(searchTerm.toLowerCase())
    
    if (filterStatus === 'critical') return matchesSearch && (product.stock === 0)
    if (filterStatus === 'low') return matchesSearch && (product.stock > 0 && product.stock <= 5)
    if (filterStatus === 'healthy') return matchesSearch && (product.stock > 5)
    
    return matchesSearch
  })

  if (!user || !user.isAdmin) {
    return (
      <div className="stock-management">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You need admin privileges to access this page.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="stock-management">
        <div className="loading">Loading stock data...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="stock-management">
        <div className="error">{error}</div>
      </div>
    )
  }

  return (
    <div className="stock-management">
      <div className="stock-header">
        <motion.div 
          className="stock-header-top"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <Link to="/admin/dashboard" className="btn-back-mia">
            ← Back to Dashboard
          </Link>
          <h1>Stock Status</h1>
        </motion.div>
        
        <motion.div 
          className="stock-controls"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="search-wrapper-mia">
            <span className="search-icon-mia">🔍</span>
            <input
              type="text"
              placeholder="Search by product name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input-mia"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="filter-select-mia"
          >
            <option value="all">Filter by Stock</option>
            <option value="critical">No Stock (0)</option>
            <option value="low">Low Stock (1-5)</option>
            <option value="healthy">Available (&gt;5)</option>
          </select>
        </motion.div>
      </div>

      <div className="stock-stats">
        {[
          { label: 'Out of Stock', value: products.filter(p => !p.stock || p.stock === 0).length, class: 'critical' },
          { label: 'Low Stock Alert', value: products.filter(p => p.stock > 0 && p.stock <= 5).length, class: 'low' },
          { label: 'Medium Inventory', value: products.filter(p => p.stock > 5 && p.stock <= 20).length, class: 'warning' },
          { label: 'Healthy Stock', value: products.filter(p => p.stock > 20).length, class: 'healthy' }
        ].map((stat, i) => (
          <motion.div 
            key={i}
            className={`stat-card ${stat.class}`}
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
        className="stock-table-container"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
      >
        <div className="stock-table">
          <table>
            <thead>
              <tr>
                <th>Product Details</th>
                <th>Current Stock</th>
                <th>Status</th>
                <th>Update Stock</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence mode='popLayout'>
                {filteredProducts.map((product, index) => (
                  <motion.tr 
                    key={product._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <td>
                      <div className="product-info">
                        <div className="product-image-mia">
                          {product.images && product.images[0] ? (
                            <img src={product.images[0]} alt={product.name} />
                          ) : (
                            <span className="placeholder">💎</span>
                          )}
                        </div>
                        <div className="product-details">
                          <span className="product-name">{product.name}</span>
                          <span className="product-id-mia">SKU: {product._id.slice(-8).toUpperCase()}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="stock-number-mia">{product.stock || 0} units</span>
                    </td>
                    <td>
                      <span className={`status-badge-mia ${getStockStatus(product.stock).class}`}>
                        {getStockStatus(product.stock).label}
                      </span>
                    </td>
                    <td>
                      <div className="stock-update-mia">
                        <input
                          type="number"
                          value={updateValues[product._id] ?? product.stock}
                          onChange={(e) => handleInputChange(product._id, e.target.value)}
                          className="stock-input-mia"
                          min="0"
                        />
                        <button
                          onClick={() => handleUpdateStock(product._id)}
                          disabled={updatingId === product._id || updateValues[product._id] === undefined || updateValues[product._id] === product.stock}
                          className="btn-mia-update"
                        >
                          {updatingId === product._id ? 'Updating...' : 'Update'}
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {filteredProducts.length === 0 && (
            <div className="no-products">
              <p>No items found with these filters.</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}

export default StockManagement