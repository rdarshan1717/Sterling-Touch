const Payment = require('../models/Payment');
const Order = require('../models/Order');
const Razorpay = require('razorpay');
const crypto = require('crypto');

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// @desc    Get Razorpay Key
// @route   GET /api/payments/razorpay/key
// @access  Private
const getRazorpayKey = async (req, res) => {
  res.status(200).json({ key: process.env.RAZORPAY_KEY_ID });
};


// @desc    Create Razorpay Order
// @route   POST /api/payments/razorpay/order
// @access  Private
const createRazorpayOrder = async (req, res) => {
  const { amount, currency = 'INR' } = req.body;

  try {
    const options = {
      amount: Math.round(amount * 100), // Razorpay expects amount in paise
      currency,
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    if (!order) {
      return res.status(500).json({ message: 'Error creating Razorpay order' });
    }

    res.status(200).json(order);
  } catch (error) {
    console.error('Razorpay Order Error:', error);
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Verify Razorpay Payment Signature
// @route   POST /api/payments/razorpay/verify
// @access  Private
const verifyRazorpayPayment = async (req, res) => {
  const { 
    razorpay_order_id, 
    razorpay_payment_id, 
    razorpay_signature,
    orderId // Our internal order ID
  } = req.body;

  try {
    const body = razorpay_order_id + '|' + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature === razorpay_signature) {
      // Payment is verified
      
      // Update our database
      const order = await Order.findById(orderId);
      if (!order) {
        return res.status(404).json({ message: 'Internal order not found' });
      }

      order.paymentStatus = 'paid';
      await order.save();

      // Update or Create Payment record
      const payment = await Payment.findOneAndUpdate(
        { razorpay_order_id },
        {
          order: orderId,
          razorpay_payment_id,
          razorpay_signature,
          status: 'success',
          method: 'card', // Razorpay handles multiple, this can be refined later if needed
          paidAt: new Date()
        },
        { new: true, upsert: true }
      );

      res.status(200).json({ success: true, message: 'Payment verified successfully', payment });
    } else {
      // Update order to failed
      await Order.findByIdAndUpdate(orderId, { paymentStatus: 'failed' });
      res.status(400).json({ success: false, message: 'Invalid signature verification' });
    }
  } catch (error) {
    console.error('Razorpay Verification Error:', error);
    res.status(500).json({ message: 'Verification failed' });
  }
};

// @desc    Record Payment Failure or Cancellation
// @route   POST /api/payments/razorpay/failure
// @access  Private
const recordPaymentFailure = async (req, res) => {
  const { orderId, razorpay_order_id, reason = 'Cancelled/Failed' } = req.body;

  try {
    const order = await Order.findById(orderId);
    if (order) {
      order.paymentStatus = 'failed';
      await order.save();
    }

    if (razorpay_order_id) {
      await Payment.findOneAndUpdate(
        { razorpay_order_id },
        { status: 'failed', order: orderId },
        { upsert: true }
      );
    }

    res.status(200).json({ success: true, message: 'Failure recorded' });
  } catch (error) {
    console.error('Record Failure Error:', error);
    res.status(500).json({ message: 'Failed to record payment failure' });
  }
};

module.exports = { 
  createRazorpayOrder,
  verifyRazorpayPayment,
  getRazorpayKey,
  recordPaymentFailure
};