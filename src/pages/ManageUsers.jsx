import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import API_URL from '../api'
import { motion, AnimatePresence } from 'framer-motion'
import { useToast } from '../hooks/useToast'
import './ManageUsers.css'

const ManageUsers = ({ user }) => {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [editingUser, setEditingUser] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const toast = useToast()

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      const response = await axios.get(`${API_URL}/users/admin/all`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setUsers(response.data)
      setError(null)
    } catch (error) {
      console.error('Error fetching users:', error)
      setError('Failed to fetch users')
      toast.error('Failed to fetch users')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateUser = async (userId, updates) => {
    try {
      const token = localStorage.getItem('token')
      await axios.put(`${API_URL}/users/admin/${userId}`, updates, {
        headers: { Authorization: `Bearer ${token}` }
      })

      toast.success('User updated successfully')
      setEditingUser(null)
      fetchUsers()
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update user'
      toast.error(message)
    }
  }

  const handleDeleteUser = async (userId) => {
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`${API_URL}/users/admin/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      toast.success('User deleted successfully')
      setDeleteConfirm(null)
      fetchUsers()
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to delete user'
      toast.error(message)
    }
  }

  const filteredUsers = users.filter(u =>
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (!user || !user.isAdmin) {
    return (
      <div className="manage-users">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You need admin privileges to manage users.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return <div className="loading">Loading users...</div>
  }

  return (
    <div className="manage-users">
      <div className="page-header">
        <motion.div 
          className="page-header-top"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <button onClick={() => navigate('/admin/dashboard')} className="btn-back-mia">
            ← Back to Dashboard
          </button>
          <h1>View Customers</h1>
        </motion.div>
        <motion.div 
          className="header-actions"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="search-wrapper-mia">
            <span className="search-icon-mia">🔍</span>
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input-mia"
            />
          </div>
        </motion.div>
      </div>

      {error && (
        <motion.div 
          className="error-message"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <p>{error}</p>
          <button onClick={fetchUsers} className="btn btn-secondary btn-sm retry-btn">
            Try Again
          </button>
        </motion.div>
      )}

      <div className="users-stats">
        <motion.div 
          className="stat-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h3>{users.length}</h3>
          <p>Total Customers</p>
        </motion.div>
        <motion.div 
          className="stat-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h3>{users.filter(u => u.isAdmin).length}</h3>
          <p>Admins</p>
        </motion.div>
        <motion.div 
          className="stat-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <h3>{users.filter(u => !u.isAdmin).length}</h3>
          <p>Customers</p>
        </motion.div>
      </div>

      <motion.div 
        className="users-table-container"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        {filteredUsers.length === 0 ? (
          <div className="no-users">
            <p>No users found matching your search.</p>
          </div>
        ) : (
          <table className="users-table">
            <thead>
              <tr>
                <th>Customer Info</th>
                <th>Email Address</th>
                <th>Role</th>
                <th>Join Date</th>
                <th>Manage</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence mode='popLayout'>
                {filteredUsers.map((u, index) => (
                  <motion.tr 
                    key={u._id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <td>
                      <div className="user-info">
                        <div className="user-avatar-mia">
                          {u.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <span className="user-name-cell">{u.name || 'Anonymous User'}</span>
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`role-badge-mia ${u.isAdmin ? 'admin' : 'user'}`}>
                        {u.isAdmin ? 'Administrator' : 'Customer'}
                      </span>
                    </td>
                    <td>
                      {new Date(u.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          onClick={() => setEditingUser(u)}
                          className="btn btn-sm btn-mia-edit"
                        >
                          Edit
                        </button>
                        {u._id !== user._id && (
                          <button
                            onClick={() => setDeleteConfirm(u)}
                            className="btn btn-sm btn-mia-delete"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        )}
      </motion.div>

      {/* Edit User Modal */}
      {editingUser && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Edit Customer Info</h2>
              <button
                onClick={() => setEditingUser(null)}
                className="close-btn"
              >
                ×
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleUpdateUser(editingUser._id, {
                  name: editingUser.name,
                  email: editingUser.email,
                  isAdmin: editingUser.isAdmin
                })
              }}
              className="edit-form"
            >
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={editingUser.name || ''}
                  onChange={(e) => setEditingUser({
                    ...editingUser,
                    name: e.target.value
                  })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={editingUser.email || ''}
                  onChange={(e) => setEditingUser({
                    ...editingUser,
                    email: e.target.value
                  })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={editingUser.isAdmin || false}
                    onChange={(e) => setEditingUser({
                      ...editingUser,
                      isAdmin: e.target.checked
                    })}
                  />
                  Admin access
                </label>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary submit-btn">
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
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
              <h2>Are you sure?</h2>
            </div>
            <div className="modal-content">
              <p>Are you sure you want to delete customer "{deleteConfirm.name}"?</p>
              <p className="warning">This will delete the customer forever.</p>
            </div>
            <div className="modal-actions">
              <button
                onClick={() => handleDeleteUser(deleteConfirm._id)}
                className="btn btn-error delete-confirm-btn"
              >
                Delete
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

export default ManageUsers