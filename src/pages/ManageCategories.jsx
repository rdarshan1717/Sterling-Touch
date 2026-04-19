import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import API_URL from '../api'
import { motion, AnimatePresence } from 'framer-motion'
import { useToast } from '../hooks/useToast'
import './ManageCategories.css'

const ManageCategories = ({ user }) => {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false) // Added for form submission state
  const toast = useToast()

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const response = await axios.get(`${API_URL}/categories`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setCategories(response.data)
      setError(null)
    } catch (error) {
      console.error('Error fetching categories:', error)
      const message = error.response?.data?.message || 'Failed to fetch categories'
      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  const handleAddCategory = async (e) => {
    e.preventDefault()
    const name = newCategoryName.trim()
    if (!name) {
      toast.error('Category name is required')
      return
    }
    // Prevent duplicates (case-insensitive) on client before request
    if (categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
      toast.error('Category name already exists')
      return
    }

    setIsSubmitting(true)
    try {
      const token = localStorage.getItem('token')
      const { data: created } = await axios.post(`${API_URL}/categories`, { name }, {
        headers: { Authorization: `Bearer ${token}` }
      })

      toast.success('Category added successfully')
      setCategories(prev => [...prev, created]) // optimistic update
      setNewCategoryName('')
      setShowAddForm(false)
    } catch (error) {
      console.error('Add category error:', error)
      const message = error.response?.data?.message || 'Failed to add category'
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditCategory = async (e) => {
    e.preventDefault()
    const name = editingCategory.name.trim()
    if (!name) {
      toast.error('Category name is required')
      return
    }
    // If unchanged, just close
    const original = categories.find(c => c._id === editingCategory._id)
    if (original && original.name === name) {
      setEditingCategory(null)
      return
    }
    // Prevent duplicates (case-insensitive)
    if (categories.some(c => c._id !== editingCategory._id && c.name.toLowerCase() === name.toLowerCase())) {
      toast.error('Category name already exists')
      return
    }

    setIsSubmitting(true)
    try {
      const token = localStorage.getItem('token')
      const { data: updated } = await axios.put(`${API_URL}/categories/${editingCategory._id}`, { name }, {
        headers: { Authorization: `Bearer ${token}` }
      })

      toast.success('Category updated successfully')
      // Optimistically update state
      setCategories(prev => prev.map(c => c._id === updated._id ? updated : c))
      setEditingCategory(null)
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update category'
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteCategory = async (categoryId) => {
    setIsSubmitting(true)
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`${API_URL}/categories/${categoryId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      toast.success('Category deleted successfully')
      setCategories(prev => prev.filter(c => c._id !== categoryId))
      setDeleteConfirm(null)
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to delete category'
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!user || !user.isAdmin) {
    return (
      <div className="manage-categories">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You need admin privileges to manage categories.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return <div className="loading">Loading categories...</div>
  }

  return (
    <div className="manage-categories">
      <div className="page-header">
        <motion.div 
          className="page-header-top"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <button onClick={() => navigate('/admin/dashboard')} className="btn-back-mia">
            ← Back to Dashboard
          </button>
          <h1>Manage Categories</h1>
        </motion.div>
        <motion.button
          onClick={() => setShowAddForm(true)}
          className="btn btn-gold"
          disabled={isSubmitting}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          {isSubmitting ? 'Adding...' : '+ Add Category'}
        </motion.button>
      </div>

      {error && (
        <motion.div 
          className="error-message"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <p>{error}</p>
          <button onClick={fetchCategories} className="btn btn-secondary btn-sm retry-btn">
            Try Again
          </button>
        </motion.div>
      )}

      <motion.div 
        className="categories-grid"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <AnimatePresence mode='popLayout'>
          {categories.length === 0 ? (
            <motion.div 
              className="no-categories"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <p>No categories found. Add your first category to get started.</p>
            </motion.div>
          ) : (
            categories.map((category, index) => (
              <motion.div 
                key={category._id} 
                className="category-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.05 }}
              >
                {editingCategory && editingCategory._id === category._id ? (
                  <form onSubmit={handleEditCategory} className="edit-form">
                    <div className="form-group">
                      <label>Category Name</label>
                      <input
                        type="text"
                        value={editingCategory.name}
                        onChange={(e) => setEditingCategory({
                          ...editingCategory,
                          name: e.target.value
                        })}
                        className="edit-input-mia"
                        autoFocus
                      />
                    </div>
                    <div className="edit-actions">
                      <button type="submit" className="btn btn-mia-gold btn-sm" disabled={isSubmitting}>
                        {isSubmitting ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCategory(null)}
                        className="btn btn-secondary btn-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="category-info">
                      <h3>{category.name}</h3>
                      <p className="category-id">ID: {category._id.slice(-8)}</p>
                    </div>
                    <div className="category-actions">
                      <button
                        onClick={() => setEditingCategory(category)}
                        className="btn btn-sm btn-mia-edit"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(category)}
                        className="btn btn-sm btn-mia-delete"
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </motion.div>

      {/* Add Category Modal */}
      {showAddForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Add New Category</h2>
              <button
                onClick={() => setShowAddForm(false)}
                className="close-btn"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAddCategory} className="add-form">
              <div className="form-group">
                <label>Category Name</label>
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Enter category name"
                  required
                  autoFocus
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary submit-btn" disabled={isSubmitting}>
                  {isSubmitting ? 'Adding...' : 'Add Category'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="btn btn-secondary cancel-btn"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Confirm Delete</h2>
            </div>
            <div className="modal-content">
              <p>Are you sure you want to delete the category "{deleteConfirm.name}"?</p>
              <p className="warning">This action cannot be undone.</p>
            </div>
            <div className="modal-actions">
              <button
                onClick={() => handleDeleteCategory(deleteConfirm._id)}
                className="btn btn-error delete-confirm-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Deleting...' : 'Delete'}
              </button>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="btn btn-secondary cancel-btn"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ManageCategories