const express = require('express');
const storage = require('../db/storage');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get activity logs (with optional filtering)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { limit = 100, userId } = req.query;
    
    let logs;
    if (userId) {
      logs = await storage.getActivityLogsByUserId(userId, parseInt(limit));
    } else {
      logs = await storage.getActivityLogs(parseInt(limit));
    }
    
    res.json({ success: true, logs });
  } catch (error) {
    console.error('[Activity Logs] Error fetching logs:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch activity logs' });
  }
});

module.exports = router;
