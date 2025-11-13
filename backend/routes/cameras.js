const express = require('express');
const router = express.Router();
const ffmpegService = require('../services/ffmpegService');
const healthChecker = require('../services/healthChecker');
const cameraMonitor = require('../services/cameraMonitor');
const storage = require('../db/storage');
const { authMiddleware, optionalAuth } = require('../middleware/auth');
const { streamLimiter } = require('../middleware/rateLimiter');
const { cameraValidators, streamValidators, sanitizeUrl, validateVpsUrl } = require('../utils/validators');

// Get all cameras - PROTECTED: Requires authentication
router.get('/', authMiddleware, async (req, res) => {
  try {
    const cameras = await storage.getAllCameras();
    
    // Enhance with live stream status
    const enhancedCameras = cameras.map(camera => {
      const isStreaming = ffmpegService.isStreamActive(camera.id);
      let streamUrl = null;
      
      // For VPS mode, always provide the VPS stream URL (stream runs on VPS, not locally)
      if (camera.streamMode === 'vps' && camera.vpsStreamUrl) {
        streamUrl = camera.vpsStreamUrl;
      } else if (isStreaming) {
        // For local mode, only provide stream URL if FFmpeg is actively streaming
        streamUrl = `/streams/camera_${camera.id}.m3u8`;
      }
      
      return {
        ...camera,
        isStreaming,
        streamUrl,
      };
    });
    
    res.json({ success: true, cameras: enhancedCameras });
  } catch (error) {
    console.error('[Cameras] Error fetching cameras:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch cameras' });
  }
});

// Get single camera - PROTECTED: Requires authentication
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const camera = await storage.getCamera(req.params.id);
    
    if (!camera) {
      return res.status(404).json({ success: false, error: 'Camera not found' });
    }
    
    // Enhance with live stream status
    const isStreaming = ffmpegService.isStreamActive(camera.id);
    let streamUrl = null;
    
    // For VPS mode, always provide the VPS stream URL (stream runs on VPS, not locally)
    if (camera.streamMode === 'vps' && camera.vpsStreamUrl) {
      streamUrl = camera.vpsStreamUrl;
    } else if (isStreaming) {
      // For local mode, only provide stream URL if FFmpeg is actively streaming
      streamUrl = `/streams/camera_${camera.id}.m3u8`;
    }
    
    const enhancedCamera = {
      ...camera,
      isStreaming,
      streamUrl,
    };
    
    res.json({ success: true, camera: enhancedCamera });
  } catch (error) {
    console.error('[Cameras] Error fetching camera:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch camera' });
  }
});

// Create new camera
router.post('/', authMiddleware, cameraValidators.create, async (req, res) => {
  try {
    const { name, location, clubId, courtId, rtspUrl, streamMode, vpsStreamUrl, vpsPushEndpoint } = req.body;
    
    // Skip sanitization for 'n/a' values (used when RTSP is optional in VPS mode)
    const sanitizedRtspUrl = (rtspUrl && rtspUrl !== 'n/a') ? sanitizeUrl(rtspUrl) : null;
    const sanitizedVpsUrl = vpsStreamUrl ? validateVpsUrl(vpsStreamUrl) : null;
    
    if (streamMode === 'vps' && !sanitizedVpsUrl) {
      return res.status(400).json({
        success: false,
        error: 'vpsStreamUrl is required when streamMode is vps'
      });
    }
    
    if (streamMode === 'local' && !sanitizedRtspUrl) {
      return res.status(400).json({
        success: false,
        error: 'rtspUrl is required when streamMode is local'
      });
    }
    
    const cameraId = `cam-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const camera = await storage.createCamera({
      id: cameraId,
      name: name.trim(),
      location: location?.trim(),
      clubId: clubId || null,
      courtId: courtId || null,
      rtspUrl: sanitizedRtspUrl || 'n/a',
      streamMode: streamMode || 'local',
      vpsStreamUrl: sanitizedVpsUrl,
      vpsPushEndpoint: vpsPushEndpoint?.trim(),
      status: 'offline',
    });
    
    console.log(`[Cameras] Created new camera ${camera.id}: ${camera.name} at ${camera.location} (Club: ${clubId}, Court: ${courtId})`);
    res.json({ success: true, camera });
  } catch (error) {
    console.error('[Cameras] Error creating camera:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to create camera' });
  }
});

// Update camera
router.put('/:id', authMiddleware, cameraValidators.update, async (req, res) => {
  try {
    const { name, location, clubId, courtId, rtspUrl, status, streamMode, vpsStreamUrl, vpsPushEndpoint } = req.body;
    
    const updates = {};
    if (name !== undefined) updates.name = name.trim();
    if (location !== undefined) updates.location = location.trim();
    if (clubId !== undefined) updates.clubId = clubId || null;
    if (courtId !== undefined) updates.courtId = courtId || null;
    
    // Handle RTSP URL updates - allow 'n/a' for VPS mode
    if (rtspUrl !== undefined) {
      if (rtspUrl && rtspUrl.trim() !== '' && rtspUrl !== 'n/a') {
        updates.rtspUrl = sanitizeUrl(rtspUrl);
      } else {
        // Empty string or 'n/a' means no RTSP URL (VPS mode)
        updates.rtspUrl = 'n/a';
      }
    } else if (streamMode === 'vps' && rtspUrl === undefined) {
      // If switching to VPS mode and no rtspUrl provided, clear it automatically
      updates.rtspUrl = 'n/a';
    }
    
    if (status !== undefined) updates.status = status;
    if (streamMode !== undefined) updates.streamMode = streamMode;
    if (vpsStreamUrl !== undefined) updates.vpsStreamUrl = vpsStreamUrl ? validateVpsUrl(vpsStreamUrl) : null;
    if (vpsPushEndpoint !== undefined) updates.vpsPushEndpoint = vpsPushEndpoint.trim();
    
    const camera = await storage.updateCamera(req.params.id, updates);
    
    if (!camera) {
      return res.status(404).json({ success: false, error: 'Camera not found' });
    }
    
    console.log(`[Cameras] Updated camera ${camera.id}`);
    res.json({ success: true, camera });
  } catch (error) {
    console.error('[Cameras] Error updating camera:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to update camera' });
  }
});

// Delete camera
router.delete('/:id', authMiddleware, cameraValidators.delete, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (ffmpegService.isStreamActive(id)) {
      ffmpegService.stopStream(id);
    }
    
    const deleted = await storage.deleteCamera(id);
    
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Camera not found' });
    }
    
    console.log(`[Cameras] Deleted camera ${id}`);
    res.json({ success: true, message: 'Camera deleted successfully' });
  } catch (error) {
    console.error('[Cameras] Error deleting camera:', error);
    res.status(500).json({ success: false, error: 'Failed to delete camera' });
  }
});

// Start streaming
router.post('/stream/start', authMiddleware, streamLimiter, streamValidators.start, async (req, res) => {
  try {
    const { cameraId } = req.body;
    
    if (!cameraId) {
      console.error('[Stream Start] Missing cameraId');
      return res.status(400).json({ success: false, error: 'cameraId is required' });
    }

    // Get camera from database to get rtspUrl and stream mode
    const camera = await storage.getCamera(cameraId);
    
    if (!camera) {
      return res.status(404).json({ success: false, error: 'Camera not found' });
    }

    console.log(`[Stream Start] Starting stream for camera ${cameraId} (mode: ${camera.streamMode})`);
    
    const result = ffmpegService.startStream(
      cameraId, 
      camera.rtspUrl, 
      camera.streamMode,
      camera.vpsStreamUrl
    );
    
    // Handle case where stream is already active
    if (!result) {
      console.log(`[Stream Start] Stream already active for camera ${cameraId}`);
      const streamUrl = camera.streamMode === 'vps' 
        ? camera.vpsStreamUrl 
        : `/streams/camera_${cameraId}.m3u8`;
      
      return res.json({ 
        success: true, 
        streamUrl,
        cameraId,
        mode: camera.streamMode,
        message: 'Stream already active'
      });
    }
    
    // Update camera status to online
    await storage.updateCamera(cameraId, { 
      status: 'online',
      lastSeen: new Date(),
    });
    
    console.log(`[Stream Start] Stream started successfully for camera ${cameraId}, streamUrl: ${result.streamUrl}`);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error(`[Stream Start] Error starting stream for camera ${req.body.cameraId}:`, error.message);
    console.error('[Stream Start] Full error:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to start stream' });
  }
});

// Stop streaming
router.post('/stream/stop', authMiddleware, streamValidators.stop, async (req, res) => {
  try {
    const { cameraId } = req.body;
    
    if (!cameraId) {
      console.error('[Stream Stop] Missing cameraId');
      return res.status(400).json({ success: false, error: 'cameraId is required' });
    }

    console.log(`[Stream Stop] Stopping stream for camera ${cameraId}`);
    const stopped = ffmpegService.stopStream(cameraId);
    
    // Update camera status to offline
    await storage.updateCamera(cameraId, { status: 'offline' });
    
    console.log(`[Stream Stop] Stream stopped for camera ${cameraId}: ${stopped}`);
    res.json({ success: stopped });
  } catch (error) {
    console.error(`[Stream Stop] Error stopping stream for camera ${req.body.cameraId}:`, error.message);
    res.status(500).json({ success: false, error: error.message || 'Failed to stop stream' });
  }
});

// Get stream status
router.get('/stream/status/:cameraId', (req, res) => {
  const { cameraId } = req.params;
  const isActive = ffmpegService.isStreamActive(cameraId);
  res.json({ cameraId, isActive });
});

// Test Connection - lightweight health check
router.post('/test-connection', authMiddleware, async (req, res) => {
  try {
    const { rtspUrl, hlsUrl, streamMode } = req.body;
    
    if (streamMode === 'vps') {
      if (!hlsUrl) {
        return res.status(400).json({ 
          success: false, 
          error: 'HLS Stream URL is required for VPS mode' 
        });
      }
      
      // Convert WebRTC URL to HLS URL for health check
      const testUrl = healthChecker.convertWebRTCtoHLS(hlsUrl);
      console.log(`[Test Connection] VPS Mode - Testing URL: ${hlsUrl} -> ${testUrl}`);
      const result = await healthChecker.checkHlsStream(testUrl);
      
      console.log(`[Test Connection] Result: ${result.success ? 'SUCCESS' : 'FAILED'} - ${result.message}`);
      
      return res.json(result);
    }
    
    if (!rtspUrl) {
      return res.status(400).json({ 
        success: false, 
        error: 'RTSP URL is required for local mode' 
      });
    }
    
    console.log(`[Test Connection] Local Mode - Testing RTSP URL`);
    const result = await healthChecker.checkRtspStream(rtspUrl);
    
    console.log(`[Test Connection] Result: ${result.success ? 'SUCCESS' : 'FAILED'} - ${result.message}`);
    
    res.json(result);
  } catch (error) {
    console.error('[Test Connection] Unexpected error:', error);
    res.status(500).json({ 
      success: false, 
      status: 'error',
      message: 'Connection test failed', 
      error: error.message 
    });
  }
});

// Verify RTSP URL or HLS URL (detailed verification with ffprobe)
router.post('/verify', authMiddleware, streamLimiter, async (req, res) => {
  try {
    const { rtspUrl, hlsUrl, streamMode } = req.body;
    
    if (streamMode === 'vps') {
      if (!hlsUrl) {
        return res.status(400).json({ 
          success: false, 
          error: 'HLS Stream URL is required for VPS mode' 
        });
      }
      
      console.log(`[Camera Verify] VPS Mode - Verifying HLS URL only: ${hlsUrl}`);
      const result = await ffmpegService.verifyHlsUrl(hlsUrl);
      
      if (result.success) {
        console.log(`[Camera Verify] HLS verification successful`);
      } else {
        console.log(`[Camera Verify] HLS verification failed: ${result.error}`);
      }
      
      return res.json(result);
    }
    
    if (!rtspUrl) {
      return res.status(400).json({ 
        success: false, 
        error: 'RTSP URL is required for local mode' 
      });
    }
    
    console.log(`[Camera Verify] Local Mode - Verifying RTSP URL: ${rtspUrl.substring(0, 20)}...`);
    const result = await ffmpegService.verifyRtspUrl(rtspUrl);
    
    if (result.success) {
      console.log(`[Camera Verify] Verification successful - ${result.streamInfo.video.width}x${result.streamInfo.video.height}`);
    } else {
      console.log(`[Camera Verify] Verification failed: ${result.error}`);
    }
    
    res.json(result);
  } catch (error) {
    console.error('[Camera Verify] Unexpected error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Verification failed', 
      details: error.message 
    });
  }
});

// Get camera health status
router.get('/health/:cameraId', async (req, res) => {
  try {
    const { cameraId } = req.params;
    const healthResult = cameraMonitor.getHealthResult(cameraId);
    
    if (!healthResult) {
      return res.json({
        cameraId,
        status: 'unknown',
        message: 'No health data available yet'
      });
    }
    
    res.json(healthResult);
  } catch (error) {
    console.error('[Camera Health] Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get camera health' 
    });
  }
});

// Manually trigger health check for a camera
router.post('/health/check/:cameraId', authMiddleware, async (req, res) => {
  try {
    const { cameraId } = req.params;
    const result = await cameraMonitor.checkSingleCamera(cameraId);
    res.json(result);
  } catch (error) {
    console.error('[Camera Health Check] Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Health check failed' 
    });
  }
});

module.exports = router;
