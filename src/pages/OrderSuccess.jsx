import { useLocation, Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import './OrderSuccess.css'

const OrderSuccess = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { orderId, total, itemCount, paymentMethod } = location.state || {}

  if (!orderId) {
    return (
      <div className="order-success-page-mia container">
        <div className="error-card-mia fade-in">
          <h2>Order Not Found</h2>
          <p>We couldn't find the details for this transaction.</p>
          <button onClick={() => navigate('/')} className="btn-mia-gold">Back to Shopping</button>
        </div>
      </div>
    )
  }

  return (
    <div className="order-success-page-mia container">
      <motion.div 
        className="success-card-mia"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="success-icon-wrapper">
          <motion.div 
            className="success-checkmark"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
          >
            ✧
          </motion.div>
        </div>

        <h1 className="mia-title-success">Sparkle Incoming!</h1>
        <p className="success-tagline">Your order has been placed successfully.</p>
        
        <div className="order-receipt-mia">
          <div className="receipt-row">
            <span className="receipt-label">Order ID</span>
            <span className="receipt-val">#{orderId.slice(-8).toUpperCase()}</span>
          </div>
          <div className="receipt-row">
            <span className="receipt-label">Payment Method</span>
            <span className="receipt-val">{paymentMethod || 'SECURE PAY'}</span>
          </div>
          <div className="receipt-row">
            <span className="receipt-label">Total Amount</span>
            <span className="receipt-val highlight">₹{total?.toLocaleString()}</span>
          </div>
          <div className="receipt-row">
            <span className="receipt-label">Items</span>
            <span className="receipt-val">{itemCount} pieces of brilliance</span>
          </div>
        </div>

        <div className="success-next-steps">
          <h3>Elegance is on its way</h3>
          <p>We've sent a confirmation email with all the details. We'll notify you as soon as your order is dispatched.</p>
        </div>

        <div className="success-action-btns">
          <Link to="/orders" className="btn-mia-gold">Track My Order</Link>
          <Link to="/" className="btn-mia-outline">Continue Collection</Link>
        </div>

        <div className="success-footer-mia">
          <p>Need help? Contact our Concierge at 1800-MIA-SHOP</p>
        </div>
      </motion.div>
    </div>
  )
}

export default OrderSuccess
