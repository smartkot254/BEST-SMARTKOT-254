const express = require('express');
const router = express.Router();
const ffmpegService = require('../services/ffmpegService');
const storage = require('../db/storage');
const { authMiddleware } = require('../middleware/auth');
const { recordingLimiter } = require('../middleware/rateLimiter');
const { recordingValidators } = require('../utils/validators');

// Start recording
router.post('/start', authMiddleware, recordingLimiter, recordingValidators.start, async (req, res) => {
  try {
    const { cameraId, rtspUrl, cameraName } = req.body;
    
    if (!cameraId || !rtspUrl || !cameraName) {
      console.error('[Recording Start] Missing required fields:', { cameraId: !!cameraId, rtspUrl: !!rtspUrl, cameraName: !!cameraName });
      return res.status(400).json({ success: false, error: 'cameraId, rtspUrl, and cameraName are required' });
    }

    if (ffmpegService.isRecording(cameraId)) {
      console.warn(`[Recording Start] Recording already in progress for camera ${cameraId}`);
      return res.status(400).json({ success: false, error: 'Recording already in progress for this camera' });
    }

    console.log(`[Recording Start] Starting recording for camera ${cameraId} (${cameraName})`);
    const recording = ffmpegService.startRecording(cameraId, rtspUrl, cameraName);
    console.log(`[Recording Start] Recording started successfully for camera ${cameraId}, filename: ${recording.filename}`);
    
    res.json({ 
      success: true,
      recording: {
        cameraId: recording.cameraId,
        cameraName: recording.cameraName,
        startTime: recording.startTime,
        filename: recording.filename
      }
    });
  } catch (error) {
    console.error(`[Recording Start] Error starting recording for camera ${req.body.cameraId}:`, error.message);
    console.error('[Recording Start] Full error:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to start recording' });
  }
});

// Stop recording
router.post('/stop', authMiddleware, recordingValidators.stop, async (req, res) => {
  try {
    const { cameraId } = req.body;
    
    if (!cameraId) {
      console.error('[Recording Stop] Missing cameraId');
      return res.status(400).json({ success: false, error: 'cameraId is required' });
    }

    console.log(`[Recording Stop] Stopping recording for camera ${cameraId}`);
    const recording = ffmpegService.stopRecording(cameraId);
    
    if (recording) {
      console.log(`[Recording Stop] Recording stopped successfully for camera ${cameraId}, duration: ${recording.duration}s, file: ${recording.filePath}`);
      
      // Save recording metadata to database
      try {
        const recordingId = `rec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const dbRecording = await storage.createRecording({
          id: recordingId,
          cameraId: recording.cameraId,
          cameraName: recording.cameraName,
          startTime: recording.startTime,
          endTime: recording.endTime,
          duration: recording.duration,
          filePath: recording.filePath,
          fileName: recording.filename,
          fileSize: recording.fileSize,
        });
        
        console.log(`[Recording Stop] Saved recording ${recordingId} to database`);
        res.json({ success: true, recording: dbRecording });
      } catch (dbError) {
        console.error('[Recording Stop] Error saving to database:', dbError);
        // Still return success since file was saved
        res.json({ success: true, recording, warning: 'Recording saved but database update failed' });
      }
    } else {
      console.warn(`[Recording Stop] No active recording found for camera ${cameraId}`);
      res.status(404).json({ success: false, error: 'No active recording found for this camera' });
    }
  } catch (error) {
    console.error(`[Recording Stop] Error stopping recording for camera ${req.body.cameraId}:`, error.message);
    res.status(500).json({ success: false, error: error.message || 'Failed to stop recording' });
  }
});

// Get all recordings
router.get('/', async (req, res) => {
  try {
    const recordings = await storage.getAllRecordings();
    res.json({ success: true, recordings });
  } catch (error) {
    console.error('[Recordings] Error fetching recordings:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch recordings' });
  }
});

// Get single recording
router.get('/:id', async (req, res) => {
  try {
    const recording = await storage.getRecording(req.params.id);
    
    if (!recording) {
      return res.status(404).json({ success: false, error: 'Recording not found' });
    }
    
    res.json({ success: true, recording });
  } catch (error) {
    console.error('[Recordings] Error fetching recording:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch recording' });
  }
});

// Delete recording
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const recording = await storage.getRecording(req.params.id);
    
    if (!recording) {
      return res.status(404).json({ success: false, error: 'Recording not found' });
    }
    
    // Delete file from disk
    const fs = require('fs');
    const path = require('path');
    const filePath = path.join(__dirname, '..', recording.filePath);
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`[Recordings] Deleted file: ${filePath}`);
    }
    
    // Delete from database
    await storage.deleteRecording(req.params.id);
    
    console.log(`[Recordings] Deleted recording ${req.params.id}`);
    res.json({ success: true, message: 'Recording deleted successfully' });
  } catch (error) {
    console.error('[Recordings] Error deleting recording:', error);
    res.status(500).json({ success: false, error: 'Failed to delete recording' });
  }
});

// Get recording status (is currently recording)
router.get('/status/:cameraId', (req, res) => {
  const { cameraId } = req.params;
  const isRecording = ffmpegService.isRecording(cameraId);
  res.json({ success: true, cameraId, isRecording });
});

// Download recording
router.get('/download/:id', async (req, res) => {
  try {
    const recording = await storage.getRecording(req.params.id);
    
    if (!recording) {
      return res.status(404).json({ success: false, error: 'Recording not found' });
    }
    
    const path = require('path');
    const filePath = path.join(__dirname, '..', recording.filePath);
    
    res.download(filePath, recording.fileName);
  } catch (error) {
    console.error('[Recordings] Error downloading recording:', error);
    res.status(500).json({ success: false, error: 'Failed to download recording' });
  }
});

// Generate share link
router.post('/:id/share', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { expiresIn } = req.body; // Optional: expires in hours
    
    const recording = await storage.getRecording(id);
    
    if (!recording) {
      return res.status(404).json({ success: false, error: 'Recording not found' });
    }
    
    // Generate unique share token
    const shareToken = `share-${Date.now()}-${Math.random().toString(36).substr(2, 12)}`;
    
    // Update recording with share link
    await storage.updateRecording(id, {
      shareLink: shareToken
    });
    
    const shareUrl = `/api/recordings/share/${shareToken}`;
    
    console.log(`[Recordings] Generated share link for recording ${id}: ${shareUrl}`);
    res.json({ 
      success: true, 
      shareUrl,
      shareToken,
      message: 'Share link generated successfully' 
    });
  } catch (error) {
    console.error('[Recordings] Error generating share link:', error);
    res.status(500).json({ success: false, error: 'Failed to generate share link' });
  }
});

// Access shared recording
router.get('/share/:shareToken', async (req, res) => {
  try {
    const { shareToken } = req.params;
    
    // Find recording by share link
    const recordings = await storage.getAllRecordings();
    const recording = recordings.find(r => r.shareLink === shareToken);
    
    if (!recording) {
      return res.status(404).json({ success: false, error: 'Shared recording not found or link expired' });
    }
    
    const path = require('path');
    const filePath = path.join(__dirname, '..', recording.filePath);
    
    // Stream the video file
    res.sendFile(filePath);
  } catch (error) {
    console.error('[Recordings] Error accessing shared recording:', error);
    res.status(500).json({ success: false, error: 'Failed to access shared recording' });
  }
});

module.exports = router;
