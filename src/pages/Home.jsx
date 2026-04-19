import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "axios";
import API_URL from "../api";
import HeroCarousel from "./HeroCarousel";
import JewelryImage from "../components/JewelryImage";
import "./Home.css";

const Home = ({ addToCart, user }) => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [addingToCart, setAddingToCart] = useState(new Set());
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const fetchProducts = async () => {
    try {
      let url = `${API_URL}/products`;
      const params = new URLSearchParams();

      if (searchTerm) params.append("search", searchTerm);
      if (selectedCategory) params.append("category", selectedCategory);

      if (params.toString().length > 0) {
        url = url + "?" + params.toString();
      }

      const response = await axios.get(url);
      setProducts(response.data);
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API_URL}/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm || selectedCategory) setSearchLoading(true);
      fetchProducts().finally(() => setSearchLoading(false));
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, selectedCategory]);

  const handleQuickAddToCart = async (productId) => {
    if (!user) return;
    setAddingToCart((prev) => new Set([...prev, productId]));
    await addToCart(productId, 1);
    setAddingToCart((prev) => {
      const updated = new Set(prev);
      updated.delete(productId);
      return updated;
    });
  };

  if (loading) {
    return (
      <div className="home-loading">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="home">
      <HeroCarousel />

      <section className="category-section container">
        <div className="section-header fade-in-up">
          <span className="section-subtitle">Discover Collections</span>
          <h2 className="section-title">Shop by Category</h2>
        </div>
        
        <div className="category-grid-styled">
          <motion.div
            whileHover={{ scale: 1.05 }}
            className={`category-card-styled ${selectedCategory === "" ? "active" : ""}`}
            onClick={() => setSelectedCategory("")}
          >
            <div className="category-image-circle all-items">
              <span className="category-label">All</span>
            </div>
            <span className="category-label">All</span>
          </motion.div>
          
          {categories.map((category) => (
            <motion.div
              key={category._id}
              whileHover={{ scale: 1.05 }}
              className={`category-card-styled ${selectedCategory === category._id ? "active" : ""}`}
              onClick={() => setSelectedCategory(category._id)}
            >
              <div className="category-image-circle">
                <span className="category-label">{category.name.charAt(0)}</span>
              </div>
              <span className="category-label">{category.name}</span>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="shop-section container" id="shop-products">
        {/* Search bar removed as requested */}

        <div className="products-grid-premium">
          {products.length === 0 ? (
            <div className="no-products">
              <p>We couldn't find items matching your search. Try another query!</p>
            </div>
          ) : (
            products.map((product, index) => {
              const isAdding = addingToCart.has(product._id);
              const images = Array.isArray(product.images) ? product.images.filter(img => img && typeof img === "string") : [];
              const hasValidImage = images.length > 0;

              return (
                <motion.div
                  key={product._id}
                  className="product-card-premium"
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: (index % 4) * 0.1, duration: 0.6 }}
                >
                  <div className="image-container">
                    <Link to={`/product/${product._id}`}>
                      <JewelryImage 
                        src={images[0]} 
                        alt={product.name} 
                      />
                    </Link>
                    <div className="quick_actions-overlay">
                      {user && (
                        <button
                          className="btn-premium-cart"
                          onClick={() => handleQuickAddToCart(product._id)}
                          disabled={isAdding}
                        >
                          {isAdding ? "Adding..." : "Add to Cart"}
                        </button>
                      )}
                      <Link to={`/product/${product._id}`} className="btn-premium-view">
                        Quick View
                      </Link>
                    </div>
                  </div>
                  
                  <div className="product-info-premium">
                    <span className="product-category-tag">{product.category?.name || "Collection"}</span>
                    <Link to={`/product/${product._id}`} className="product-name-premium">
                      {product.name}
                    </Link>
                    <p className="product-price-premium">₹{product.price.toLocaleString()}</p>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </section>

      {/* Modern Promotional Banner Section - Only for Guests */}
      {!user && (
        <section className="promo-banner-section container fade-in-up">
          <div className="promo-banner-premium" style={{ 
            background: 'var(--mia-gold-gradient)',
            borderRadius: 'var(--radius-lg)',
            padding: '60px',
            color: 'white',
            textAlign: 'center',
            marginTop: '60px'
          }}>
            <h2 style={{ fontSize: '2.5rem', marginBottom: '15px' }}>Member Exclusive</h2>
            <p style={{ fontSize: '1.2rem', marginBottom: '30px', opacity: 0.9 }}>Get 10% off on your first purchase. Use code: WELCOME10</p>
            <Link to="/register" className="btn btn-primary" style={{ background: 'white', color: 'var(--mia-gold)', border: 'none' }}>
              Join Now
            </Link>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;
