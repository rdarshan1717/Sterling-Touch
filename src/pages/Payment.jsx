import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import API_URL from '../api'
import PaymentLoading from '../components/PaymentLoading'
import './Payment.css'

const Payment = ({ clearCart }) => {
  const location = useLocation()
  const navigate = useNavigate()
  const { orderData } = location.state || {}
  
  const [paymentMethod, setPaymentMethod] = useState('online')
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingMessage, setProcessingMessage] = useState('Securing your transaction...')

  useEffect(() => {
    window.scrollTo(0, 0)
    if (!orderData) {
      navigate('/cart')
    }
  }, [orderData, navigate])

  if (!orderData) return null

  const { fullName, email, phone, shippingAddress, orderItems, totalPrice } = orderData


  const handleRazorpayPayment = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        alert('Session expired. Please login again.')
        navigate('/login')
        return
      }

      setProcessingMessage('Initialising secure payment gateway...')
      
      // 1. Get Razorpay Key from backend
      const { data: { key } } = await axios.get(`${API_URL}/payments/razorpay/key`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (!key) {
        throw new Error('Razorpay Key not found. Please contact support.')
      }

      // 2. Create Order in Razorpay backend
      const { data: rzpOrder } = await axios.post(`${API_URL}/payments/razorpay/order`, {
        amount: totalPrice,
        currency: 'INR'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })

      setProcessingMessage('Waiting for payment confirmation...')

      const options = {
        key: key,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        name: 'Sterling Touch',
        description: 'Payment for your Jewelry Selection',
        image: '/public/8990534.png',
        order_id: rzpOrder.id,
        handler: async function (response) {
          try {
            setProcessingMessage('Verifying payment signature...')
            setIsProcessing(true)

            const verificationData = {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: null // We'll create our internal order first or update it
            }

            // 3. Create Internal Order first (to get orderId)
            const orderPayload = {
              orderItems: (orderItems || []).map(item => ({
                product: item?.product,
                name: item?.name || 'Jewelry Piece',
                quantity: item?.quantity || 1,
                price: item?.price || 0,
                image: item?.image || ''
              })),
              shippingAddress: {
                street: shippingAddress?.street || '',
                city: shippingAddress?.city || '',
                state: shippingAddress?.state || '',
                postalCode: shippingAddress?.postalCode || '',
                country: shippingAddress?.country || 'India'
              },
              paymentMethod: 'ONLINE',
              totalPrice: totalPrice || 0
            }

            const internalOrderResponse = await axios.post(`${API_URL}/orders`, orderPayload, {
              headers: { Authorization: `Bearer ${token}` }
            })

            const internalOrderId = internalOrderResponse.data?._id
            verificationData.orderId = internalOrderId

            // 4. Verify Payment in backend
            const verifyResponse = await axios.post(`${API_URL}/payments/razorpay/verify`, verificationData, {
              headers: { Authorization: `Bearer ${token}` }
            })

            if (verifyResponse.data.success) {
              if (clearCart) await clearCart()
              
              setProcessingMessage('Transaction Successful! Finalizing...')
              
              setTimeout(() => {
                navigate('/order-success', {
                  state: {
                    orderId: internalOrderId,
                    total: totalPrice || 0,
                    itemCount: (orderItems || []).length,
                    paymentMethod: 'RAZORPAY'
                  }
                })
              }, 1500)
            } else {
              throw new Error('Payment verification failed.')
            }
          } catch (error) {
            console.error('Verification Error:', error)
            alert(error.response?.data?.message || error.message || 'Verification failed.')
            setIsProcessing(false)
          }
        },
        prefill: {
          name: fullName || '',
          email: email || '',
          contact: phone || ''
        },
        notes: {
          address: `${shippingAddress?.street}, ${shippingAddress?.city}`
        },
        theme: {
          color: '#D4AF37'
        },
        modal: {
          ondismiss: function() {
            setIsProcessing(false)
            setProcessingMessage('')
          }
        }
      }

      const rzp1 = new window.Razorpay(options)
      rzp1.on('payment.failed', function (response) {
        alert('Payment Failed: ' + response.error.description)
        setIsProcessing(false)
      })
      rzp1.open()

    } catch (error) {
      console.error('Razorpay Error:', error)
      alert(error.response?.data?.message || error.message || 'Could not initiate Razorpay.')
      setIsProcessing(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsProcessing(true)

    if (paymentMethod === 'cod') {
      try {
        setProcessingMessage('Processing your cash on delivery order...')
        const token = localStorage.getItem('token')
        const payload = {
          orderItems: (orderItems || []).map(item => ({
            product: item?.product,
            name: item?.name || 'Jewelry Piece',
            quantity: item?.quantity || 1,
            price: item?.price || 0,
            image: item?.image || ''
          })),
          shippingAddress: {
            street: shippingAddress?.street || '',
            city: shippingAddress?.city || '',
            state: shippingAddress?.state || '',
            postalCode: shippingAddress?.postalCode || '',
            country: shippingAddress?.country || 'India'
          },
          paymentMethod: 'COD',
          totalPrice: totalPrice || 0
        }

        const response = await axios.post(`${API_URL}/orders`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        })

        if (clearCart) await clearCart()

        setTimeout(() => {
          navigate('/order-success', {
            state: {
              orderId: response.data?._id,
              total: totalPrice || 0,
              itemCount: (orderItems || []).length,
              paymentMethod: 'COD'
            }
          })
        }, 1000)
      } catch (error) {
        alert(error.response?.data?.message || 'Order creation failed.')
        setIsProcessing(false)
      }
    } else {
      // Use Razorpay for Card and UPI
      handleRazorpayPayment()
    }
  }

  return (
    <div className="payment-page-mia container">
      {isProcessing && <PaymentLoading message={processingMessage} />}
      <div className="payment-header-mia">
        <h1 className="mia-title">Secure Payment</h1>
        <p className="payment-subtitle">Finalize your order to begin the journey</p>
      </div>

      <div className="payment-layout-mia">
        <div className="payment-main-mia">
          <div className="payment-method-tabs">
            <button 
              className={`method-tab ${paymentMethod === 'online' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('online')}
            >
              <span>💳</span> Online Payment
            </button>
            <button 
              className={`method-tab ${paymentMethod === 'cod' ? 'active' : ''}`}
              onClick={() => setPaymentMethod('cod')}
            >
              <span>💵</span> COD
            </button>
          </div>

          <form onSubmit={handleSubmit} className="premium-form-mia">
            {paymentMethod === 'online' && (
              <div className="payment-section-mia fade-in online-payment-info">
                <h3 className="section-title-mia">Pay Securely with Razorpay</h3>
                <div className="payment-benefits-mia">
                  <div className="benefit-item-mia">
                    <span>⚡</span> Instantly Secured & Verified
                  </div>
                  <div className="benefit-item-mia">
                    <span>💬</span> 24/7 Transaction Support
                  </div>
                  <div className="benefit-item-mia">
                    <span>🛡️</span> End-to-End SSL Encryption
                  </div>
                </div>
                <div className="accepted-methods-mia">
                  <p>All major payment methods accepted:</p>
                  <div className="method-icons-mia">
                    <span className="app-badge">UPI (GPay/PhonePe/Paytm)</span>
                    <span className="app-badge">Credit / Debit Cards</span>
                    <span className="app-badge">Netbanking</span>
                    <span className="app-badge">Wallets</span>
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'cod' && (
              <div className="payment-section-mia fade-in">
                <h3 className="section-title-mia">Cash on Delivery</h3>
                <p className="cod-note">
                  Pay <strong>₹{totalPrice.toLocaleString()}</strong> in cash when your jewelry arrives. 
                  Our delivery partner will verify the contents at your doorstep.
                </p>
              </div>
            )}

            <div className="payment-actions-mia">
              <button 
                type="button" 
                className="btn-mia-outline"
                onClick={() => navigate('/checkout')}
                disabled={isProcessing}
              >
                BACK TO SHIPPING
              </button>
              <button 
                type="submit" 
                className="btn-mia-gold btn-flex-grow btn-huge-mia"
                disabled={isProcessing}
              >
                {isProcessing ? 'VERIFYING...' : `PAY ₹${totalPrice.toLocaleString()}`}
              </button>
            </div>
          </form>
        </div>

        <aside className="payment-side-mia">
          <div className="order-summary-card-mia shadow-soft">
            <h3 className="section-title-mia">Your Selection</h3>
            <div className="compact-items-mia">
              {orderItems.map((item, idx) => (
                <div key={idx} className="mini-item-mia">
                  <img src={item.image} alt={item.name} />
                  <div className="mini-item-details">
                    <p className="item-name">{item.name}</p>
                    <p className="item-qty">Qty: {item.quantity}</p>
                  </div>
                  <p className="item-price">₹{(item.price * item.quantity).toLocaleString()}</p>
                </div>
              ))}
            </div>
            
            <div className="payment-breakdown-mia">
              <div className="break-row">
                <span>Payable Amount</span>
                <span className="final-amount">₹{totalPrice.toLocaleString()}</span>
              </div>
            </div>

            <div className="trust-footer-mia">
              <span>💳 Securely Processed by Mia Pay</span>
              <p>Certified SSL Encryption</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default Payment
