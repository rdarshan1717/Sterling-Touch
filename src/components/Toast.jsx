import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import './Toast.css'

const Toast = ({ message, type = 'info', duration = 3000, onClose }) => {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false)
      setTimeout(() => onClose && onClose(), 400) // Wait for exit animation
    }, duration)

    return () => clearTimeout(timer)
  }, [duration, onClose])

  const getIcon = () => {
    switch (type) {
      case 'success':
        return '✧' // Sparkle for premium feel
      case 'error':
        return '✕'
      case 'warning':
        return '!'
      default:
        return 'i'
    }
  }

  return (
    <motion.div 
      className={`toast-mia toast-${type}`}
      initial={{ opacity: 0, y: 50, scale: 0.9, x: 20 }}
      animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.9, x: 20 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
    >
      <div className="toast-icon-mia">
        {getIcon()}
      </div>
      <div className="toast-content-mia">
        {message}
      </div>
      <button 
        className="toast-close-mia" 
        onClick={() => {
          setIsVisible(false)
          setTimeout(() => onClose && onClose(), 400)
        }}
      >
        ×
      </button>
      <div className="toast-progress-mia" style={{ animationDuration: `${duration}ms` }}></div>
    </motion.div>
  )
}

export const ToastContainer = ({ toasts, removeToast }) => {
  return (
    <div className="toast-container-mia">
      <AnimatePresence>
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            duration={toast.duration}
            onClose={() => removeToast(toast.id)}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}

export default Toast
