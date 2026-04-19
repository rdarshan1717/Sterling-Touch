// routes/adminRoutes.js
const express = require("express");
const router = express.Router();
const {
  addProduct,
  deleteProduct,
  getAllProducts
} = require("../controllers/adminController");

const { protect, admin } = require("../middleware/authMiddleware");

// Routes
router.post("/add", protect, admin, addProduct);
router.delete("/:id", protect, admin, deleteProduct);
router.get("/", protect, admin, getAllProducts);

module.exports = router;
