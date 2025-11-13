const express = require('express');
const storage = require('../db/storage');
const { authMiddleware } = require('../middleware/auth');
const { logActivity } = require('../middleware/activityLogger');
const { requireRole } = require('../middleware/roleAuth');

const router = express.Router();

// Get all courts (super_admin only)
router.get('/', authMiddleware, requireRole('super_admin'), async (req, res) => {
  try {
    const { clubId } = req.query;
    
    let courts;
    if (clubId) {
      courts = await storage.getCourtsByClubId(clubId);
    } else {
      courts = await storage.getAllCourts();
    }
    
    res.json({ success: true, courts });
  } catch (error) {
    console.error('[Courts] Error fetching courts:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch courts' });
  }
});

// Get single court (super_admin only)
router.get('/:id', authMiddleware, requireRole('super_admin'), async (req, res) => {
  try {
    const court = await storage.getCourt(req.params.id);
    
    if (!court) {
      return res.status(404).json({ success: false, error: 'Court not found' });
    }
    
    res.json({ success: true, court });
  } catch (error) {
    console.error('[Courts] Error fetching court:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch court' });
  }
});

// Create new court (super_admin only)
router.post('/', authMiddleware, requireRole('super_admin'), logActivity('court_created', 'courts'), async (req, res) => {
  try {
    const { clubId, name, courtNumber, surfaceType, description } = req.body;
    
    if (!clubId || !name) {
      return res.status(400).json({ success: false, error: 'Club ID and court name are required' });
    }
    
    // Verify club exists
    const club = await storage.getClub(clubId);
    if (!club) {
      return res.status(404).json({ success: false, error: 'Club not found' });
    }
    
    const courtId = `court-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newCourt = await storage.createCourt({
      id: courtId,
      clubId,
      name,
      courtNumber: courtNumber || null,
      surfaceType: surfaceType || null,
      description: description || null,
      status: 'active',
    });
    
    res.json({ success: true, court: newCourt });
  } catch (error) {
    console.error('[Courts] Error creating court:', error);
    res.status(500).json({ success: false, error: 'Failed to create court' });
  }
});

// Update court (super_admin only)
router.put('/:id', authMiddleware, requireRole('super_admin'), logActivity('court_updated', 'courts'), async (req, res) => {
  try {
    const { name, courtNumber, surfaceType, description, status } = req.body;
    
    const updates = {};
    if (name) updates.name = name;
    if (courtNumber !== undefined) updates.courtNumber = courtNumber;
    if (surfaceType !== undefined) updates.surfaceType = surfaceType;
    if (description !== undefined) updates.description = description;
    if (status) updates.status = status;
    
    const updatedCourt = await storage.updateCourt(req.params.id, updates);
    
    if (!updatedCourt) {
      return res.status(404).json({ success: false, error: 'Court not found' });
    }
    
    res.json({ success: true, court: updatedCourt });
  } catch (error) {
    console.error('[Courts] Error updating court:', error);
    res.status(500).json({ success: false, error: 'Failed to update court' });
  }
});

// Delete court (super_admin only)
router.delete('/:id', authMiddleware, requireRole('super_admin'), logActivity('court_deleted', 'courts'), async (req, res) => {
  try {
    const deleted = await storage.deleteCourt(req.params.id);
    
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Court not found' });
    }
    
    res.json({ success: true, message: 'Court deleted successfully' });
  } catch (error) {
    console.error('[Courts] Error deleting court:', error);
    res.status(500).json({ success: false, error: 'Failed to delete court' });
  }
});

module.exports = router;
