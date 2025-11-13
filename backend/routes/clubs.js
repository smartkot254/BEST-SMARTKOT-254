const express = require('express');
const storage = require('../db/storage');
const { authMiddleware } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');
const { requireRole } = require('../middleware/roleAuth');

const router = express.Router();

// Get all clubs (super_admin only)
router.get('/', authMiddleware, requireRole('super_admin'), async (req, res) => {
  try {
    const clubs = await storage.getAllClubs();
    res.json({ success: true, clubs });
  } catch (error) {
    console.error('[Clubs] Error fetching clubs:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch clubs' });
  }
});

// Get single club (super_admin only)
router.get('/:id', authMiddleware, requireRole('super_admin'), async (req, res) => {
  try {
    const club = await storage.getClub(req.params.id);
    
    if (!club) {
      return res.status(404).json({ success: false, error: 'Club not found' });
    }
    
    res.json({ success: true, club });
  } catch (error) {
    console.error('[Clubs] Error fetching club:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch club' });
  }
});

// Create new club (super_admin only)
router.post('/', authMiddleware, requireRole('super_admin'), logActivity('club_created', 'clubs'), async (req, res) => {
  try {
    const { name, description, address, phone, email, logo } = req.body;
    
    if (!name) {
      return res.status(400).json({ success: false, error: 'Club name is required' });
    }
    
    const clubId = `club-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newClub = await storage.createClub({
      id: clubId,
      name,
      description: description || null,
      address: address || null,
      phone: phone || null,
      email: email || null,
      logo: logo || null,
      status: 'active',
      createdBy: req.user.userId,
    });
    
    res.json({ success: true, club: newClub });
  } catch (error) {
    console.error('[Clubs] Error creating club:', error);
    res.status(500).json({ success: false, error: 'Failed to create club' });
  }
});

// Update club (super_admin only)
router.put('/:id', authMiddleware, requireRole('super_admin'), logActivity('club_updated', 'clubs'), async (req, res) => {
  try {
    const { name, description, address, phone, email, logo, status } = req.body;
    
    const updates = {};
    if (name) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (address !== undefined) updates.address = address;
    if (phone !== undefined) updates.phone = phone;
    if (email !== undefined) updates.email = email;
    if (logo !== undefined) updates.logo = logo;
    if (status) updates.status = status;
    
    const updatedClub = await storage.updateClub(req.params.id, updates);
    
    if (!updatedClub) {
      return res.status(404).json({ success: false, error: 'Club not found' });
    }
    
    res.json({ success: true, club: updatedClub });
  } catch (error) {
    console.error('[Clubs] Error updating club:', error);
    res.status(500).json({ success: false, error: 'Failed to update club' });
  }
});

// Delete club (super_admin only)
router.delete('/:id', authMiddleware, requireRole('super_admin'), logActivity('club_deleted', 'clubs'), async (req, res) => {
  try {
    const deleted = await storage.deleteClub(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Club not found' });
    }
    
    res.json({ success: true, message: 'Club deleted successfully' });
  } catch (error) {
    console.error('[Clubs] Error deleting club:', error);
    res.status(500).json({ success: false, error: 'Failed to delete club' });
  }
});

module.exports = router;
