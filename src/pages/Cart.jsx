import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import axios from 'axios'
import API_URL from '../api'
import JewelryImage from '../components/JewelryImage'
import PaymentLoading from '../components/PaymentLoading'
import './Cart.css'

const Cart = ({ cart, user, updateCartItem, removeFromCart, cartLoading }) => {
  const navigate = useNavigate()
  const [processingItems, setProcessingItems] = useState(new Set())
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingMessage, setProcessingMessage] = useState('')

  const handleQuantityUpdate = async (productId, newQuantity) => {
    setProcessingItems(prev => new Set([...prev, productId]))
    await updateCartItem(productId, newQuantity)
    setProcessingItems(prev => {
      const updated = new Set(prev)
      updated.delete(productId)
      return updated
    })
  }

  const handleRemoveItem = async (productId) => {
    setProcessingItems(prev => new Set([...prev, productId]))
    await removeFromCart(productId)
    setProcessingItems(prev => {
      const updated = new Set(prev)
      updated.delete(productId)
      return updated
    })
  }

  const calculateSubtotal = () => {
    return cart.reduce((total, item) => {
      const quantity = item.quantity || 1
      return total + (item.product.price * quantity)
    }, 0)
  }

  const handleRazorpayPayment = async () => {
    let internalOrderId = null
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        alert('Session expired. Please login again.')
        navigate('/login')
        return
      }

      setIsProcessing(true)
      setProcessingMessage('Securely retrieving your profile...')

      // 1. Get User Profile for address
      const profileResponse = await axios.get(`${API_URL}/users/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const userProfile = profileResponse.data.user
      const address = userProfile.address || {
        street: 'Testing Street',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400001',
        country: 'India'
      }

      setProcessingMessage('Generating your order...')

      // 2. Create Internal Order (status: pending)
      const orderPayload = {
        orderItems: cart.map(item => ({
          product: item.product._id,
          name: item.product.name,
          quantity: item.quantity || item.qty,
          price: item.product.price,
          image: item.product.images?.[0]
        })),
        shippingAddress: address,
        paymentMethod: 'ONLINE',
        totalPrice: calculateSubtotal()
      }

      const internalOrderResponse = await axios.post(`${API_URL}/orders`, orderPayload, {
        headers: { Authorization: `Bearer ${token}` }
      })
      internalOrderId = internalOrderResponse.data?._id

      setProcessingMessage('Initialising payment gateway...')
      
      // 3. Get Razorpay Key and create Razorpay Order
      const { data: { key } } = await axios.get(`${API_URL}/payments/razorpay/key`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      const { data: rzpOrder } = await axios.post(`${API_URL}/payments/razorpay/order`, {
        amount: calculateSubtotal(),
        currency: 'INR'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })

      const options = {
        key: key,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        name: 'Sterling Touch',
        description: `Purchase #${internalOrderId}`,
        order_id: rzpOrder.id,
        handler: async function (response) {
          setProcessingMessage('Verifying signature...')
          try {
            await axios.post(`${API_URL}/payments/razorpay/verify`, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: internalOrderId
            }, {
              headers: { Authorization: `Bearer ${token}` }
            })

            if (clearCart) await clearCart()
            setProcessingMessage('Success! Redirecting...')
            setTimeout(() => {
              navigate('/order-success', {
                state: {
                  orderId: internalOrderId,
                  total: calculateSubtotal(),
                  itemCount: cart.length,
                  paymentMethod: 'RAZORPAY'
                }
              })
            }, 1000)
          } catch (error) {
            alert('Verification failed. Contact support.')
            setIsProcessing(false)
          }
        },
        prefill: {
          name: userProfile.name || '',
          email: userProfile.email || '',
        },
        theme: { color: '#D4AF37' },
        modal: {
          ondismiss: async function() {
            setProcessingMessage('Payment dismissed.')
            await axios.post(`${API_URL}/payments/razorpay/failure`, {
              orderId: internalOrderId,
              razorpay_order_id: rzpOrder.id
            }, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {})
            setIsProcessing(false)
          }
        }
      }

      const rzp1 = new window.Razorpay(options)
      rzp1.on('payment.failed', async function (response) {
        setProcessingMessage('Payment failed.')
        await axios.post(`${API_URL}/payments/razorpay/failure`, {
          orderId: internalOrderId,
          razorpay_order_id: rzpOrder.id,
          reason: response.error.description
        }, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {})
        alert(`Failed: ${response.error.description}`)
        setIsProcessing(false)
      })
      rzp1.open()

    } catch (error) {
      console.error('Checkout Error:', error)
      alert('Could not initiate payment. Please try again.')
      setIsProcessing(false)
    }
  }

  if (!user) {
    return (
      <div className="cart-page-premium container">
        <div className="cart-empty-state fade-in-up">
          <div className="empty-icon">🔐</div>
          <h2>Join the Circle</h2>
          <p>Please log in to view and manage your collection.</p>
          <Link to="/login" className="btn btn-gold btn-lg">Login Now</Link>
        </div>
      </div>
    )
  }

  if (cartLoading && cart.length === 0) {
    return (
      <div className="cart-page-premium container">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Gathering your treasures...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="cart-page-premium container">
      {isProcessing && <PaymentLoading message={processingMessage} />}
      <div className="cart-header-mia fade-in-up">
        <h1 className="mia-title">Your Collection</h1>
        {cart.length > 0 && <p className="item-count-sub">{cart.length} items in total</p>}
      </div>

      {cart.length === 0 ? (
        <div className="cart-empty-state fade-in-up">
          <div className="empty-icon">💎</div>
          <h2>Your bag is empty</h2>
          <p>Discover something brilliant and start your collection today.</p>
          <Link to="/" className="btn btn-gold btn-lg">Explore Shop</Link>
        </div>
      ) : (
        <div className="cart-layout-mia">
          <div className="cart-items-column">
            {cart.map((item, index) => {
              if (!item.product) return null;
              const isProcessing = processingItems.has(item.product._id)
              const quantity = item.quantity || 1
              const firstImage = (item.product.images && item.product.images[0]) || null

              return (
                <motion.div 
                  key={item.product._id} 
                  className={`cart-card-mia ${isProcessing ? 'processing' : ''}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="item-preview-mia">
                    <JewelryImage 
                      src={firstImage} 
                      alt={item.product?.name} 
                    />
                  </div>

                  <div className="item-info-mia">
                    <div className="item-brand-tag">{item.product?.category?.name || "Premium Collection"}</div>
                    <Link to={`/product/${item.product?._id}`} className="item-title-mia">
                      {item.product?.name}
                    </Link>
                    <div className="item-quantity-row">
                      <div className="qty-selector-mia">
                        <button
                          onClick={() => handleQuantityUpdate(item.product?._id, Math.max(0, quantity - 1))}
                          disabled={isProcessing || quantity <= 1}
                        >
                          −
                        </button>
                        <span>{quantity}</span>
                        <button
                          onClick={() => handleQuantityUpdate(item.product?._id, quantity + 1)}
                          disabled={isProcessing}
                        >
                          +
                        </button>
                      </div>
                      <button
                        onClick={() => handleRemoveItem(item.product?._id)}
                        className="remove-link-mia"
                        disabled={isProcessing}
                      >
                        {isProcessing ? 'Removing...' : 'Remove'}
                      </button>
                    </div>
                  </div>

                  <div className="item-price-column">
                    <div className="item-price-mia">₹{(item.product?.price * quantity).toLocaleString()}</div>
                    {quantity > 1 && <div className="unit-price-mia">₹{(item.product?.price || 0).toLocaleString()} each</div>}
                  </div>
                </motion.div>
              )
            })}
          </div>

          <div className="cart-summary-column">
            <div className="summary-card-mia">
              <h3>Order Summary</h3>
              <div className="summary-rows">
                <div className="summ-row">
                  <span>Subtotal</span>
                  <span>₹{calculateSubtotal().toLocaleString()}</span>
                </div>
                <div className="summ-row">
                  <span>Shipping</span>
                  <span className="free-tag">Free</span>
                </div>
                <div className="summ-row promo-row">
                  <input type="text" placeholder="Promo Code" className="promo-input" />
                  <button className="apply-btn">Apply</button>
                </div>
                <div className="summ-row total-row">
                  <span>Total (Inc. GST)</span>
                  <span>₹{calculateSubtotal().toLocaleString()}</span>
                </div>
              </div>

              <button 
                onClick={handleRazorpayPayment} 
                className="btn btn-gold btn-block checkout-mia"
                disabled={isProcessing}
              >
                {isProcessing ? 'PROCESSING...' : `PAY NOW • ₹${calculateSubtotal().toLocaleString()}`}
              </button>

              <div className="payment-icons">
                {/* Visual placeholders for payment security */}
                <span className="secure-badge">🔒 Secure Checkout</span>
              </div>
            </div>
            
            <Link to="/" className="continue-shop-link">
              ← Continue Shopping
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

export default Cart
