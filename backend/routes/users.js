const express = require('express');
const bcrypt = require('bcryptjs');
const storage = require('../db/storage');
const { authMiddleware } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');
const { requireRole } = require('../middleware/roleAuth');

const router = express.Router();

// Get all users (super_admin only)
router.get('/', authMiddleware, requireRole('super_admin'), async (req, res) => {
  try {
    const users = await storage.getAllUsers();
    
    // Remove password hashes before sending
    const sanitizedUsers = users.map(user => {
      const { passwordHash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    res.json({ success: true, users: sanitizedUsers });
  } catch (error) {
    console.error('[Users] Error fetching users:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch users' });
  }
});

// Get single user (super_admin only)
router.get('/:id', authMiddleware, requireRole('super_admin'), async (req, res) => {
  try {
    const user = await storage.getUser(req.params.id);
    
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const { passwordHash, ...userWithoutPassword } = user;
    res.json({ success: true, user: userWithoutPassword });
  } catch (error) {
    console.error('[Users] Error fetching user:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch user' });
  }
});

// Create new user (super_admin only)
router.post('/', authMiddleware, requireRole('super_admin'), logActivity('user_created', 'users'), async (req, res) => {
  try {
    const { email, password, firstName, lastName, role, clubId } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }
    
    // Check if user already exists
    const existingUser = await storage.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'User with this email already exists' });
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newUser = await storage.createUser({
      id: userId,
      email: email.toLowerCase(),
      passwordHash,
      firstName: firstName || null,
      lastName: lastName || null,
      role: role || 'viewer',
      status: 'active',
      clubId: clubId || null,
      createdBy: req.user.userId,
    });
    
    const { passwordHash: _, ...userWithoutPassword } = newUser;
    res.json({ success: true, user: userWithoutPassword });
  } catch (error) {
    console.error('[Users] Error creating user:', error);
    res.status(500).json({ success: false, error: 'Failed to create user' });
  }
});

// Update user (super_admin only)
router.put('/:id', authMiddleware, requireRole('super_admin'), logActivity('user_updated', 'users'), async (req, res) => {
  try {
    const { email, firstName, lastName, role, status, clubId, password } = req.body;
    
    const updates = {};
    if (email) updates.email = email.toLowerCase();
    if (firstName !== undefined) updates.firstName = firstName;
    if (lastName !== undefined) updates.lastName = lastName;
    if (role) updates.role = role;
    if (status) updates.status = status;
    if (clubId !== undefined) updates.clubId = clubId;
    if (password) {
      updates.passwordHash = await bcrypt.hash(password, 10);
    }
    
    const updatedUser = await storage.updateUser(req.params.id, updates);
    
    if (!updatedUser) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const { passwordHash: _, ...userWithoutPassword } = updatedUser;
    res.json({ success: true, user: userWithoutPassword });
  } catch (error) {
    console.error('[Users] Error updating user:', error);
    res.status(500).json({ success: false, error: 'Failed to update user' });
  }
});

// Delete user (super_admin only)
router.delete('/:id', authMiddleware, requireRole('super_admin'), logActivity('user_deleted', 'users'), async (req, res) => {
  try {
    const deleted = await storage.deleteUser(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('[Users] Error deleting user:', error);
    res.status(500).json({ success: false, error: 'Failed to delete user' });
  }
});

module.exports = router;
