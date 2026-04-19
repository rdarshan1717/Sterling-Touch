import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import API_URL from '../api'
import { motion, AnimatePresence } from 'framer-motion'
import { useToast } from '../hooks/useToast'
import './AddProduct.css'

const AddProduct = ({ user }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    discountPrice: '',
    category: '',
    stock: 0,
    material: '',
    weight: '',
    purity: '',
    images: [''],
    isActive: true,
    isFeatured: false
  })
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadingCategories, setLoadingCategories] = useState(true)
  const navigate = useNavigate()
  const toast = useToast()

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`${API_URL}/categories`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setCategories(response.data)
    } catch (error) {
      console.error('Error fetching categories:', error)
      toast.error('Failed to load categories')
    } finally {
      setLoadingCategories(false)
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleImageChange = (index, value) => {
    const newImages = [...formData.images]
    newImages[index] = value
    setFormData(prev => ({
      ...prev,
      images: newImages
    }))
  }

  const addImageField = () => {
    setFormData(prev => ({
      ...prev,
      images: [...prev.images, '']
    }))
  }

  const removeImageField = (index) => {
    if (formData.images.length > 1) {
      const newImages = formData.images.filter((_, i) => i !== index)
      setFormData(prev => ({
        ...prev,
        images: newImages
      }))
    }
  }

  const validateForm = () => {
    if (!formData.name.trim()) {
      toast.error('Product name is required')
      return false
    }
    if (!formData.description.trim()) {
      toast.error('Product description is required')
      return false
    }
    if (!formData.price || formData.price <= 0) {
      toast.error('Valid price is required')
      return false
    }
    if (!formData.category) {
      toast.error('Please select a category')
      return false
    }
    if (!formData.images[0].trim()) {
      toast.error('At least one image URL is required')
      return false
    }
    
    // Validate image URLs - allow both direct image links and CDN URLs
    const urlPattern = /^https?:\/\/.+/
    for (let i = 0; i < formData.images.length; i++) {
      const imageUrl = formData.images[i].trim()
      if (imageUrl && !urlPattern.test(imageUrl)) {
        toast.error(`Invalid image URL at position ${i + 1}. Please use a valid HTTP/HTTPS URL`)
        return false
      }
    }
    
    return true
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      
      const productData = {
        ...formData,
        price: parseFloat(formData.price),
        discountPrice: formData.discountPrice ? parseFloat(formData.discountPrice) : undefined,
        stock: parseInt(formData.stock) || 0,
        weight: formData.weight ? parseFloat(formData.weight) : undefined,
        brand: 'Generic', // Default for backend consistency
        images: formData.images.filter(img => img.trim() !== '')
      }

      console.log('🚀 SUBMITTING PRODUCT DATA:', productData)

      await axios.post(`${API_URL}/products`, productData, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      toast.success('Product added successfully!')
      navigate('/admin/dashboard')
    } catch (error) {
      console.error('Error adding product:', error)
      const message = error.response?.data?.message || 'Failed to add product'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    navigate('/admin/dashboard')
  }

  if (!user || !user.isAdmin) {
    return (
      <div className="add-product">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You need admin privileges to access this page.</p>
          <button onClick={() => navigate('/')} className="btn btn-secondary">
            Back to Home
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="add-product">
      <motion.div 
        className="add-product-header"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1>Add New Collection Item</h1>
        <p>Curate your gallery by adding a new masterpiece with all its intricate details</p>
      </motion.div>

      <motion.div 
        className="add-product-container"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
      >
        <form onSubmit={handleSubmit} className="product-form">
          {/* Section 1: Core Information */}
          <div className="form-section">
            <motion.h3
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              Core Information
            </motion.h3>
            
            <div className="form-group">
              <label htmlFor="name">Product Title *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Diamond Studded Gold Ring"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="category">Gallery Category *</label>
                {loadingCategories ? (
                  <div className="loading-select">Fetching collections...</div>
                ) : (
                  <select
                    id="category"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select a collection</option>
                    {categories.map(category => (
                      <option key={category._id} value={category._id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="stock">Initial Inventory *</label>
                <input
                  type="number"
                  id="stock"
                  name="stock"
                  value={formData.stock}
                  onChange={handleChange}
                  placeholder="0"
                  min="0"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="price">Master Price (₹) *</label>
                <input
                  type="number"
                  id="price"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  placeholder="0"
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="discountPrice">Promotional Price (₹)</label>
                <input
                  type="number"
                  id="discountPrice"
                  name="discountPrice"
                  value={formData.discountPrice}
                  onChange={handleChange}
                  placeholder="0"
                  min="0"
                  step="0.01"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Jewelry Specifications */}
          <div className="form-section">
            <motion.h3
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              Jewelry Specifications
            </motion.h3>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="material">Material / Metal Type</label>
                <input
                  type="text"
                  id="material"
                  name="material"
                  value={formData.material}
                  onChange={handleChange}
                  placeholder="e.g. 22K Yellow Gold"
                />
              </div>

              <div className="form-group">
                <label htmlFor="purity">Purity / Karat</label>
                <input
                  type="text"
                  id="purity"
                  name="purity"
                  value={formData.purity}
                  onChange={handleChange}
                  placeholder="e.g. 22K (916 Hallmarked)"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="weight">Gross Weight (grams)</label>
                <input
                  type="number"
                  id="weight"
                  name="weight"
                  value={formData.weight}
                  onChange={handleChange}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Product Story */}
          <div className="form-section">
            <motion.h3
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              Product Story
            </motion.h3>
            <div className="form-group">
              <label htmlFor="description">Craftsmanship & Design Highlights *</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe the inspiration, design elements and craftsmanship details..."
                required
              />
            </div>
          </div>

          {/* Section 4: Visual Gallery */}
          <div className="form-section">
            <motion.h3
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 }}
            >
              Visual Gallery
            </motion.h3>
            <div className="image-help">
              <p>Visual Guidelines</p>
              <ul>
                <li>High-resolution JPG or WebP images are preferred.</li>
                <li>Ensure images highlight the jewelry's intricate details.</li>
                <li>At least one evocative master image is required.</li>
              </ul>
            </div>
            
            <AnimatePresence>
              {formData.images.map((image, index) => (
                <motion.div 
                  key={index} 
                  className="image-input-group"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="form-group">
                    <label htmlFor={`image-${index}`}>
                      Gallery Image URL {index + 1} {index === 0 && '*'}
                    </label>
                    <div className="image-input-container">
                      <input
                        type="url"
                        id={`image-${index}`}
                        value={image}
                        onChange={(e) => handleImageChange(index, e.target.value)}
                        placeholder="https://images.luxury.com/product-view.jpg"
                        required={index === 0}
                      />
                      {formData.images.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeImageField(index)}
                          className="remove-image-btn"
                          title="Remove variation"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {image && (
                    <motion.div 
                      className="image-preview-container"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                    >
                      <div className="image-preview">
                        <img src={image} alt={`Visual Preview ${index + 1}`} onError={(e) => {
                          e.target.style.display = 'none'
                        }} />
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
            
            <button
              type="button"
              onClick={addImageField}
              className="add-image-btn-mia"
            >
              + Add Visual Variation
            </button>
          </div>

          {/* Section 5: Visibility Settings */}
          <div className="form-section">
            <motion.h3
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 }}
            >
              Visibility Settings
            </motion.h3>
            
            <div className="checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                />
                Live in Store (Active)
              </label>
            </div>

            <div className="checkbox-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="isFeatured"
                  checked={formData.isFeatured}
                  onChange={handleChange}
                />
                Highlight in Featured Selection
              </label>
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              onClick={handleCancel}
              className="btn-mia-cancel"
              disabled={loading}
            >
              Discard Changes
            </button>
            <button
              type="submit"
              className="btn-mia-submit"
              disabled={loading}
            >
              {loading ? 'Adding To Gallery...' : 'Publish Masterpiece'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}

export default AddProduct
