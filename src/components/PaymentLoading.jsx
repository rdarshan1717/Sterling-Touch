import { motion } from 'framer-motion'
import './PaymentLoading.css'

const PaymentLoading = ({ message = "Securing Your Transaction" }) => {
  return (
    <div className="payment-loading-overlay">
      <div className="payment-loading-card">
        <div className="shimmer-ring">
          <motion.div 
            className="ring-inner"
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
          />
          <div className="ring-pulse" />
          <span className="premium-icon">✧</span>
        </div>
        
        <h2 className="loading-title">Processing</h2>
        <p className="loading-subtitle">{message}</p>
        
        <div className="loading-steps">
          <motion.div 
            className="loading-step"
            initial={{ opacity: 0.3 }}
            animate={{ opacity: 1 }}
            transition={{ repeat: Infinity, repeatType: "mirror", duration: 1 }}
          >
            Verifying details...
          </motion.div>
          <div className="step-bar">
            <motion.div 
              className="step-progress"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 3, ease: "easeInOut" }}
            />
          </div>
        </div>
        
        <div className="security-badges">
          <span>🔒 256-Bit SSL Encryption</span>
          <p>This may take a few moments. Please do not refresh.</p>
        </div>
      </div>
    </div>
  )
}

export default PaymentLoading
