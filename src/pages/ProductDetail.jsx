import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import API_URL from '../api';
import JewelryImage from '../components/JewelryImage';
import './ProductDetail.css';

const ProductDetail = ({ addToCart, user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [mainImage, setMainImage] = useState('');
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });
  const [showZoom, setShowZoom] = useState(false);
  const imageRef = useRef(null);

  useEffect(() => {
    fetchProduct();
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    if (product && product.images && product.images.length > 0) {
      setMainImage(product.images[0]);
    } else if (product && product.image) {
      setMainImage(product.image);
    }
  }, [product]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/products/${id}`);
      setProduct(response.data);
    } catch (error) {
      setError('Product not found');
      console.error('Error fetching product:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async (redirect = true) => {
    if (!user) {
      navigate('/login');
      return false;
    }

    setAddingToCart(true);
    const success = await addToCart(id, quantity);
    setAddingToCart(false);

    if (success && redirect) {
      navigate('/cart');
    }
    return success;
  };

  const handleBuyNow = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setBuyingNow(true);
    const success = await addToCart(id, quantity);
    setBuyingNow(false);

    if (success) {
      navigate('/checkout');
    }
  };

  const handleMouseMove = (e) => {
    if (!imageRef.current) return;
    const { left, top, width, height } = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomPos({ x, y });
  };

  if (loading) {
    return (
      <div className="product-detail-loading">
        <div className="spinner-mia"></div>
        <p>REVEALING BRILLIANCE...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="product-error-container">
        <div className="error-card">
          <h2>Oops! Product not found</h2>
          <p>It seems this piece of history has moved.</p>
          <button onClick={() => navigate('/')} className="btn-mia-secondary">
            Return to Collection
          </button>
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      className="product-detail-page-premium"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
    >
      <div className="container">
        <div className="product-detail-grid">
          {/* LEFT: Image Section */}
          <div className="product-gallery-mia">
            <div className="gallery-sticky-wrapper">
              <div 
                className="main-image-viewport"
                onMouseEnter={() => setShowZoom(true)}
                onMouseLeave={() => setShowZoom(false)}
                onMouseMove={handleMouseMove}
                ref={imageRef}
              >
                <JewelryImage 
                  src={mainImage} 
                  alt={product.name} 
                  className="mia-main-img" 
                  objectFit="contain"
                />
                
                <AnimatePresence>
                  {showZoom && mainImage && (
                    <motion.div 
                      className="zoom-overlay"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      style={{
                        backgroundImage: `url(${mainImage})`,
                        backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`
                      }}
                    />
                  )}
                </AnimatePresence>
              </div>

              {product.images && product.images.length > 1 && (
                <div className="thumbnail-list-mia">
                  {product.images.map((img, index) => (
                    <div
                      key={index}
                      className={`thumb-box-mia ${mainImage === img ? 'active' : ''}`}
                      onClick={() => setMainImage(img)}
                    >
                      <JewelryImage src={img} alt={`view ${index + 1}`} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Info Section */}
          <div className="product-info-mia">
            <div className="breadcrumb-mia">
              <Link to="/">Home</Link> / <span>{product.category?.name || 'Jewelry'}</span>
            </div>
            
            <h1 className="mia-product-title">{product.name}</h1>
            <div className="mia-price-section">
              <span className="mia-current-price">₹{product.price.toLocaleString()}</span>
              <span className="mia-price-note">MRP (Incl. of all taxes)</span>
            </div>

            <div className="mia-divider"></div>

            <p className="mia-product-desc">{product.description}</p>

            <div className="mia-spec-grid">
              {product.material && (
                <div className="spec-item">
                  <span className="spec-label">Material</span>
                  <span className="spec-val">{product.material}</span>
                </div>
              )}
              {product.category && (
                <div className="spec-item">
                  <span className="spec-label">Collection</span>
                  <span className="spec-val">{product.category.name}</span>
                </div>
              )}
              <div className="spec-item">
                <span className="spec-label">Availability</span>
                <span className={`spec-val stock-${product.stock > 0 ? 'in' : 'out'}`}>
                  {product.stock > 0 ? `${product.stock} in stock` : 'Out of Stock'}
                </span>
              </div>
            </div>

            <div className="mia-purchase-controls">
              <div className="mia-qty-box">
                <span className="qty-label">Quantity</span>
                <div className="qty-stepper">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button>
                  <input type="number" value={quantity} readOnly />
                  <button onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}>+</button>
                </div>
              </div>

              <div className="mia-action-btns">
                <button
                  onClick={() => handleAddToCart(true)}
                  className="btn-mia-outline"
                  disabled={addingToCart || product.stock === 0}
                >
                  {addingToCart ? 'ADDING...' : 'ADD TO CART'}
                </button>
                <button
                  onClick={handleBuyNow}
                  className="btn-mia-gold"
                  disabled={buyingNow || product.stock === 0}
                >
                  {buyingNow ? 'PROCESSING...' : 'BUY NOW'}
                </button>
              </div>
            </div>

            <div className="mia-trust-badges">
              <div className="badge-item">
                <span className="badge-icon">🚚</span>
                <span>Free Express Shipping</span>
              </div>
              <div className="badge-item">
                <span className="badge-icon">🛡️</span>
                <span>Authentic Certified</span>
              </div>
              <div className="badge-item">
                <span className="badge-icon">🔄</span>
                <span>7-Day Easy Returns</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductDetail;