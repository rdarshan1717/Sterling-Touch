import axios from 'axios'
import API_URL from '../api'
import JewelryImage from '../components/JewelryImage'
import PaymentLoading from '../components/PaymentLoading'
import './Checkout.css'

const Checkout = ({ cart, user, clearCart }) => {
  const navigate = useNavigate()
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingMessage, setProcessingMessage] = useState('Securing your transaction...')
  const [formData, setFormData] = useState({
    fullName: user?.name || '',
    email: user?.email || '',
    phone: '',
    street: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India'
  })

  const calculateSubtotal = () => {
    if (!cart || !Array.isArray(cart)) return 0
    return cart.reduce((total, item) => {
      const quantity = item?.quantity || item?.qty || 0
      const price = item?.product?.price || 0
      return total + (price * quantity)
    }, 0)
  }

  const calculateShipping = () => {
    // Free shipping for jewelry usually
    return 0
  }

  const calculateTax = () => {
    const subtotal = calculateSubtotal()
    // 3% GST for gold/jewelry in India
    return subtotal * 0.03
  }

  const calculateTotal = () => {
    return calculateSubtotal() + calculateShipping() + calculateTax()
  }

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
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
      setProcessingMessage('Generating your order...')

      // 1. Create Internal Order first (status: pending)
      const orderPayload = {
        orderItems: cart.map(item => ({
          product: item.product._id,
          name: item.product.name,
          quantity: item.quantity || item.qty,
          price: item.product.price,
          image: item.product.images?.[0]
        })),
        shippingAddress: {
          street: formData.street,
          city: formData.city,
          state: formData.state,
          postalCode: formData.postalCode,
          country: formData.country || 'India'
        },
        paymentMethod: 'ONLINE',
        totalPrice: calculateTotal()
      }

      const internalOrderResponse = await axios.post(`${API_URL}/orders`, orderPayload, {
        headers: { Authorization: `Bearer ${token}` }
      })
      internalOrderId = internalOrderResponse.data?._id

      setProcessingMessage('Initialising secure payment gateway...')
      
      // 2. Get Razorpay Key and create Razorpay Order
      const { data: { key } } = await axios.get(`${API_URL}/payments/razorpay/key`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      const { data: rzpOrder } = await axios.post(`${API_URL}/payments/razorpay/order`, {
        amount: calculateTotal(),
        currency: 'INR'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })

      const options = {
        key: key,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        name: 'Sterling Touch',
        description: `Order #${internalOrderId}`,
        image: '/public/8990534.png', // Replace with your logo
        order_id: rzpOrder.id,
        handler: async function (response) {
          setProcessingMessage('Verifying payment signature...')
          try {
            const verificationData = {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: internalOrderId
            }

            const verifyResponse = await axios.post(`${API_URL}/payments/razorpay/verify`, verificationData, {
              headers: { Authorization: `Bearer ${token}` }
            })

            if (verifyResponse.data.success) {
              if (clearCart) await clearCart()
              setProcessingMessage('Payment successful! Redirecting...')
              setTimeout(() => {
                navigate('/order-success', {
                  state: {
                    orderId: internalOrderId,
                    total: calculateTotal(),
                    itemCount: cart.length,
                    paymentMethod: 'RAZORPAY'
                  }
                })
              }, 1500)
            } else {
              throw new Error('Payment verification failed.')
            }
          } catch (error) {
            console.error('Verification failed:', error)
            alert('Verification failed. Please contact support.')
            setIsProcessing(false)
          }
        },
        prefill: {
          name: formData.fullName || '',
          email: formData.email || '',
          contact: formData.phone || ''
        },
        theme: {
          color: '#D4AF37'
        },
        modal: {
          ondismiss: async function() {
            setProcessingMessage('Payment cancelled.')
            try {
              await axios.post(`${API_URL}/payments/razorpay/failure`, {
                orderId: internalOrderId,
                razorpay_order_id: rzpOrder.id,
                reason: 'User cancelled the checkout'
              }, {
                headers: { Authorization: `Bearer ${token}` }
              })
            } catch (e) { console.warn('Failed to record cancellation') }
            setIsProcessing(false)
          }
        }
      }

      const rzp1 = new window.Razorpay(options)
      
      rzp1.on('payment.failed', async function (response) {
        setProcessingMessage('Payment failed.')
        try {
          await axios.post(`${API_URL}/payments/razorpay/failure`, {
            orderId: internalOrderId,
            razorpay_order_id: rzpOrder.id,
            reason: response.error.description
          }, {
            headers: { Authorization: `Bearer ${token}` }
          })
        } catch (e) { console.warn('Failed to record failure') }
        alert(`Payment Failed: ${response.error.description}`)
        setIsProcessing(false)
      })

      rzp1.open()

    } catch (error) {
      console.error('Checkout Error:', error)
      const errorMsg = error.response?.data?.message || 'Could not process order.'
      alert(`Error: ${errorMsg}`)
      setIsProcessing(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    
    if (!user) {
      navigate('/login')
      return
    }

    // Validate required fields
    const requiredFields = ['fullName', 'email', 'street', 'city', 'state', 'postalCode']
    const missingFields = requiredFields.filter(field => !formData[field].trim())
    
    if (missingFields.length > 0) {
      alert(`Please fill in all required fields: ${missingFields.join(', ')}`)
      return
    }

    // Trigger Razorpay directly
    handleRazorpayPayment()
  }

  if (!user) {
    return (
      <div className="checkout-page-mia container">
        <div className="checkout-empty-state fade-in">
          <h2>Please log in to finalize your purchase</h2>
          <button onClick={() => navigate('/login')} className="btn-mia-gold">Login Now</button>
        </div>
      </div>
    )
  }

  if (!cart || cart.length === 0) {
    return (
      <div className="checkout-page-mia container">
        <div className="checkout-empty-state fade-in">
          <h2>Your treasure box is empty</h2>
          <p>Add some brilliance to your collection before checking out.</p>
          <button onClick={() => navigate('/')} className="btn-mia-gold">Discover Jewelry</button>
        </div>
      </div>
    )
  }

  return (
    <div className="checkout-page-mia container">
      {isProcessing && <PaymentLoading message={processingMessage} />}
      <div className="checkout-header-mia">
        <h1 className="mia-title">Checkout</h1>
        <div className="checkout-nav-hint">
          <span>Shipping</span> → <span>Payment</span> → <span>Confirmation</span>
        </div>
      </div>

      <div className="checkout-layout-mia">
        <div className="checkout-main-mia">
          <form onSubmit={handleSubmit} className="premium-form-mia">
            <section className="checkout-section-mia">
              <h3 className="section-title-mia">Contact Information</h3>
              <div className="input-grid-mia">
                <div className="input-group-mia">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    placeholder="Enter your full name"
                    required
                  />
                </div>
                <div className="input-group-mia">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>
              <div className="input-group-mia">
                <label>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="+91 XXXX XXX XXX"
                />
              </div>
            </section>

            <section className="checkout-section-mia">
              <h3 className="section-title-mia">Shipping Address</h3>
              <div className="input-group-mia">
                <label>Street Address *</label>
                <input
                  type="text"
                  name="street"
                  value={formData.street}
                  onChange={handleInputChange}
                  placeholder="House No., Building Name, Street"
                  required
                />
              </div>
              <div className="input-group-mia">
                <label>Address Line 2 (Optional)</label>
                <input
                  type="text"
                  name="addressLine2"
                  value={formData.addressLine2}
                  onChange={handleInputChange}
                  placeholder="Area, Landmark"
                />
              </div>
              <div className="input-grid-mia tri">
                <div className="input-group-mia">
                  <label>City *</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="input-group-mia">
                  <label>State *</label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="input-group-mia">
                  <label>Pincode *</label>
                  <input
                    type="text"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>
            </section>

            <div className="checkout-actions-mia">
              <button 
                type="button" 
                className="btn-mia-outline"
                onClick={() => navigate('/cart')}
                disabled={isProcessing}
              >
                BACK TO CART
              </button>
              <button 
                type="submit" 
                className="btn-mia-gold btn-flex-grow"
                disabled={isProcessing}
              >
                {isProcessing ? 'PROCESSING...' : `PAY NOW • ₹${calculateTotal().toLocaleString()}`}
              </button>
            </div>
          </form>
        </div>

        <aside className="checkout-side-mia">
          <div className="order-summary-card-mia">
            <h3 className="section-title-mia">Order Summary</h3>
            <div className="summary-items-mia">
              {cart.map((item, index) => {
                const quantity = item.quantity || item.qty || 0
                return (
                  <div key={item.product?._id || index} className="summary-item-mia">
                    <div className="item-img-box-mia">
                      <JewelryImage 
                        src={item.product?.images?.[0]} 
                        alt={item.product?.name} 
                      />
                    </div>
                    <div className="item-info-mia">
                      <h4>{item.product?.name || 'Jewelry Piece'}</h4>
                      <span>Qty: {quantity}</span>
                    </div>
                    <div className="item-price-mia">
                      ₹{((item.product?.price || 0) * quantity).toLocaleString()}
                    </div>
                  </div>
                )
              })}
            </div>
            
            <div className="summary-calc-mia">
              <div className="calc-row-mia">
                <span>Subtotal</span>
                <span>₹{calculateSubtotal().toLocaleString()}</span>
              </div>
              <div className="calc-row-mia">
                <span>Shipping</span>
                <span className="free-tag">FREE</span>
              </div>
              <div className="calc-row-mia">
                <span>GST (3%)</span>
                <span>₹{calculateTax().toLocaleString()}</span>
              </div>
              <div className="calc-total-mia">
                <span>Total Amount</span>
                <span>₹{calculateTotal().toLocaleString()}</span>
              </div>
            </div>
            
            <div className="secured-checkout-mia">
              <span>🔒 256-Bit SSL Secured Checkout</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default Checkout
