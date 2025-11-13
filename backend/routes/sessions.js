const express = require('express');
const router = express.Router();
const { db } = require('../db/index');
const { courtSessions, courts, cameras, clubs } = require('../db/schema');
const { eq, and, isNull, desc, lt, sql } = require('drizzle-orm');
const { authMiddleware } = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');

/**
 * Sanitize camera data for public endpoints
 * Remove sensitive information like RTSP credentials
 */
function sanitizeCameraForPublic(camera) {
  if (!camera) return null;
  
  return {
    id: camera.id,
    name: camera.name,
    status: camera.status,
    streamMode: camera.streamMode
    // Do not expose rtspUrl, vpsStreamUrl with credentials, or any other sensitive fields
  };
}

// Start a new session
router.post('/start', authMiddleware, async (req, res) => {
  try {
    const { courtId, cameraId } = req.body;
    
    if (!courtId) {
      return res.status(400).json({ 
        success: false, 
        message: 'courtId is required' 
      });
    }
    
    // Get court details to get clubId
    const court = await db.select().from(courts).where(eq(courts.id, courtId)).limit(1);
    
    if (!court || court.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Court not found' 
      });
    }
    
    const clubId = court[0].clubId;
    
    // Check if there's already an active session for this court
    const existingSession = await db.select()
      .from(courtSessions)
      .where(and(
        eq(courtSessions.courtId, courtId),
        eq(courtSessions.status, 'active'),
        isNull(courtSessions.endTime)
      ))
      .limit(1);
      
    if (existingSession && existingSession.length > 0) {
      return res.status(409).json({ 
        success: false, 
        message: 'Court already has an active session' 
      });
    }
    
    // Create new session
    const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newSession = {
      id: sessionId,
      clubId,
      courtId,
      cameraId: cameraId || null,
      status: 'active',
      startTime: new Date(),
      endTime: null,
      duration: null
    };
    
    await db.insert(courtSessions).values(newSession);
    
    res.json({ 
      success: true, 
      session: newSession,
      message: 'Session started successfully' 
    });
  } catch (error) {
    console.error('Error starting session:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to start session' 
    });
  }
});

// End a session
router.post('/:id/end', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'completed' or 'aborted'
    
    // Get the session
    const session = await db.select()
      .from(courtSessions)
      .where(eq(courtSessions.id, id))
      .limit(1);
      
    if (!session || session.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Session not found' 
      });
    }
    
    if (session[0].status !== 'active') {
      return res.status(400).json({ 
        success: false, 
        message: 'Session is not active' 
      });
    }
    
    // Calculate duration in seconds
    const endTime = new Date();
    const startTime = new Date(session[0].startTime);
    const duration = Math.floor((endTime - startTime) / 1000);
    
    // Update session
    await db.update(courtSessions)
      .set({
        endTime,
        duration,
        status: status || 'completed'
      })
      .where(eq(courtSessions.id, id));
    
    const updatedSession = {
      ...session[0],
      endTime,
      duration,
      status: status || 'completed'
    };
    
    res.json({ 
      success: true, 
      session: updatedSession,
      message: 'Session ended successfully' 
    });
  } catch (error) {
    console.error('Error ending session:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to end session' 
    });
  }
});

// Get active sessions for a club
router.get('/active', authMiddleware, async (req, res) => {
  try {
    const { clubId } = req.query;
    
    if (!clubId) {
      return res.status(400).json({ 
        success: false, 
        message: 'clubId is required' 
      });
    }
    
    // Get active sessions with court and camera details
    const activeSessions = await db.select({
      session: courtSessions,
      court: courts,
      camera: cameras,
    })
      .from(courtSessions)
      .leftJoin(courts, eq(courtSessions.courtId, courts.id))
      .leftJoin(cameras, eq(courtSessions.cameraId, cameras.id))
      .where(and(
        eq(courtSessions.clubId, clubId),
        eq(courtSessions.status, 'active'),
        isNull(courtSessions.endTime)
      ))
      .orderBy(desc(courtSessions.startTime));
    
    res.json({ 
      success: true, 
      sessions: activeSessions 
    });
  } catch (error) {
    console.error('Error fetching active sessions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch active sessions' 
    });
  }
});

// Get all sessions for a club (with optional filtering)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { clubId, courtId, status, limit = 50 } = req.query;
    
    if (!clubId) {
      return res.status(400).json({ 
        success: false, 
        message: 'clubId is required' 
      });
    }
    
    let query = db.select({
      session: courtSessions,
      court: courts,
      camera: cameras,
    })
      .from(courtSessions)
      .leftJoin(courts, eq(courtSessions.courtId, courts.id))
      .leftJoin(cameras, eq(courtSessions.cameraId, cameras.id));
    
    // Build where conditions
    const conditions = [eq(courtSessions.clubId, clubId)];
    
    if (courtId) {
      conditions.push(eq(courtSessions.courtId, courtId));
    }
    
    if (status) {
      conditions.push(eq(courtSessions.status, status));
    }
    
    const sessions = await query
      .where(and(...conditions))
      .orderBy(desc(courtSessions.startTime))
      .limit(parseInt(limit));
    
    res.json({ 
      success: true, 
      sessions 
    });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch sessions' 
    });
  }
});

// Get session by ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    const sessionData = await db.select({
      session: courtSessions,
      court: courts,
      camera: cameras,
    })
      .from(courtSessions)
      .leftJoin(courts, eq(courtSessions.courtId, courts.id))
      .leftJoin(cameras, eq(courtSessions.cameraId, cameras.id))
      .where(eq(courtSessions.id, id))
      .limit(1);
    
    if (!sessionData || sessionData.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Session not found' 
      });
    }
    
    res.json({ 
      success: true, 
      session: sessionData[0] 
    });
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch session' 
    });
  }
});

// Anonymous player session start (QR code flow) - NO AUTH REQUIRED
router.post('/player/start', async (req, res) => {
  try {
    const { courtId, playerName } = req.body;
    
    if (!courtId || !playerName) {
      return res.status(400).json({ 
        success: false, 
        message: 'courtId and playerName are required' 
      });
    }
    
    // Get court details to get clubId and associated camera
    const courtData = await db.select({
      court: courts,
      camera: cameras,
    })
      .from(courts)
      .leftJoin(cameras, eq(cameras.courtId, courts.id))
      .where(eq(courts.id, courtId))
      .limit(1);
    
    if (!courtData || courtData.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Court not found' 
      });
    }
    
    const court = courtData[0].court;
    const camera = courtData[0].camera;
    
    // Check if there's already an active session for this court
    const existingSession = await db.select()
      .from(courtSessions)
      .where(and(
        eq(courtSessions.courtId, courtId),
        eq(courtSessions.status, 'active'),
        isNull(courtSessions.endTime)
      ))
      .limit(1);
      
    if (existingSession && existingSession.length > 0) {
      return res.status(409).json({ 
        success: false, 
        message: 'Court already has an active session',
        activeSession: existingSession[0]
      });
    }
    
    // Create new session
    const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const now = new Date();
    const newSession = {
      id: sessionId,
      clubId: court.clubId,
      courtId,
      cameraId: camera ? camera.id : null,
      userId: null,
      playerName,
      status: 'active',
      startTime: now,
      lastActivity: now,
      endTime: null,
      duration: null
    };
    
    await db.insert(courtSessions).values(newSession);
    
    // If camera exists, update its status to online
    if (camera) {
      await db.update(cameras)
        .set({ status: 'online', lastSeen: now })
        .where(eq(cameras.id, camera.id));
    }
    
    res.json({ 
      success: true, 
      session: newSession,
      camera: sanitizeCameraForPublic(camera), // Sanitize camera data
      court: court,
      message: 'Session started successfully' 
    });
  } catch (error) {
    console.error('Error starting player session:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to start session' 
    });
  }
});

// Heartbeat to keep session alive - NO AUTH REQUIRED
router.post('/player/:id/heartbeat', async (req, res) => {
  try {
    const { id } = req.params;
    
    const session = await db.select()
      .from(courtSessions)
      .where(eq(courtSessions.id, id))
      .limit(1);
      
    if (!session || session.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Session not found' 
      });
    }
    
    if (session[0].status !== 'active') {
      return res.status(400).json({ 
        success: false, 
        message: 'Session is not active' 
      });
    }
    
    // Update last activity
    await db.update(courtSessions)
      .set({ lastActivity: new Date() })
      .where(eq(courtSessions.id, id));
    
    res.json({ 
      success: true, 
      message: 'Activity recorded' 
    });
  } catch (error) {
    console.error('Error updating session activity:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update activity' 
    });
  }
});

// End player session - NO AUTH REQUIRED
router.post('/player/:id/end', async (req, res) => {
  try {
    const { id } = req.params;
    
    const session = await db.select()
      .from(courtSessions)
      .where(eq(courtSessions.id, id))
      .limit(1);
      
    if (!session || session.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Session not found' 
      });
    }
    
    if (session[0].status !== 'active') {
      return res.status(400).json({ 
        success: false, 
        message: 'Session is not active' 
      });
    }
    
    // Calculate duration in seconds
    const endTime = new Date();
    const startTime = new Date(session[0].startTime);
    const duration = Math.floor((endTime - startTime) / 1000);
    
    // Update session
    await db.update(courtSessions)
      .set({
        endTime,
        duration,
        status: 'completed'
      })
      .where(eq(courtSessions.id, id));
    
    const updatedSession = {
      ...session[0],
      endTime,
      duration,
      status: 'completed'
    };
    
    res.json({ 
      success: true, 
      session: updatedSession,
      message: 'Session ended successfully' 
    });
  } catch (error) {
    console.error('Error ending player session:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to end session' 
    });
  }
});

// Auto-end inactive sessions (called by cron or periodic check)
router.post('/cleanup-inactive', async (req, res) => {
  try {
    const inactivityThreshold = 5 * 60 * 1000; // 5 minutes in milliseconds
    const thresholdTime = new Date(Date.now() - inactivityThreshold);
    
    // Find all active sessions with last activity > 5 minutes ago
    const inactiveSessions = await db.select()
      .from(courtSessions)
      .where(and(
        eq(courtSessions.status, 'active'),
        lt(courtSessions.lastActivity, thresholdTime)
      ));
    
    let endedCount = 0;
    
    for (const session of inactiveSessions) {
      const endTime = new Date();
      const startTime = new Date(session.startTime);
      const duration = Math.floor((endTime - startTime) / 1000);
      
      await db.update(courtSessions)
        .set({
          endTime,
          duration,
          status: 'completed'
        })
        .where(eq(courtSessions.id, session.id));
      
      endedCount++;
    }
    
    res.json({ 
      success: true, 
      message: `Ended ${endedCount} inactive sessions`,
      endedCount
    });
  } catch (error) {
    console.error('Error cleaning up inactive sessions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to cleanup inactive sessions' 
    });
  }
});

// Get active player session by court ID - NO AUTH REQUIRED
router.get('/player/court/:courtId/active', async (req, res) => {
  try {
    const { courtId } = req.params;
    
    const sessionData = await db.select({
      session: courtSessions,
      court: courts,
      camera: cameras,
      club: clubs,
    })
      .from(courtSessions)
      .leftJoin(courts, eq(courtSessions.courtId, courts.id))
      .leftJoin(cameras, eq(courtSessions.cameraId, cameras.id))
      .leftJoin(clubs, eq(courtSessions.clubId, clubs.id))
      .where(and(
        eq(courtSessions.courtId, courtId),
        eq(courtSessions.status, 'active'),
        isNull(courtSessions.endTime)
      ))
      .limit(1);
    
    if (!sessionData || sessionData.length === 0) {
      return res.json({ 
        success: true, 
        session: null 
      });
    }
    
    // Sanitize camera data before sending to public endpoint
    const sanitizedData = {
      ...sessionData[0],
      camera: sanitizeCameraForPublic(sessionData[0].camera)
    };
    
    res.json({ 
      success: true, 
      session: sanitizedData 
    });
  } catch (error) {
    console.error('Error fetching active player session:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch active session' 
    });
  }
});

module.exports = router;
