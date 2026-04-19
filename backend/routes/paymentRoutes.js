const express = require('express');
const router = express.Router();
const { 
  createRazorpayOrder, 
  verifyRazorpayPayment,
  getRazorpayKey,
  recordPaymentFailure
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

router.get('/razorpay/key', protect, getRazorpayKey);
router.post('/razorpay/order', protect, createRazorpayOrder);
router.post('/razorpay/verify', protect, verifyRazorpayPayment);
router.post('/razorpay/failure', protect, recordPaymentFailure);

module.exports = router;

