const healthChecker = require('./healthChecker');
const storage = require('../db/storage');

class CameraMonitor {
  constructor() {
    this.isRunning = false;
    this.interval = null;
    this.checkInterval = 30000; // Check every 30 seconds
    this.healthResults = new Map(); // Store latest health check results
  }
  
  start() {
    if (this.isRunning) {
      console.log('[Camera Monitor] Already running');
      return;
    }
    
    console.log(`[Camera Monitor] Starting with ${this.checkInterval}ms interval`);
    this.isRunning = true;
    
    // Run first check immediately
    this.checkAllCameras();
    
    // Then schedule periodic checks
    this.interval = setInterval(() => {
      this.checkAllCameras();
    }, this.checkInterval);
  }
  
  stop() {
    if (!this.isRunning) {
      return;
    }
    
    console.log('[Camera Monitor] Stopping');
    this.isRunning = false;
    
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }
  
  async checkAllCameras() {
    try {
      const cameras = await storage.getAllCameras();
      
      if (!cameras || cameras.length === 0) {
        return;
      }
      
      console.log(`[Camera Monitor] Checking ${cameras.length} camera(s)`);
      
      // Check all cameras in parallel for speed
      const results = await Promise.all(
        cameras.map(camera => this.checkAndUpdateCamera(camera))
      );
      
      const online = results.filter(r => r.status === 'online').length;
      const offline = results.filter(r => r.status === 'offline').length;
      const errors = results.filter(r => r.status === 'error' || r.status === 'timeout').length;
      
      console.log(`[Camera Monitor] Check complete: ${online} online, ${offline} offline, ${errors} errors`);
    } catch (error) {
      console.error('[Camera Monitor] Error during camera check:', error);
    }
  }
  
  async checkAndUpdateCamera(camera) {
    try {
      // Perform health check
      const healthResult = await healthChecker.checkCamera(camera);
      
      // Store the health result
      this.healthResults.set(camera.id, healthResult);
      
      // Determine new status
      const newStatus = healthResult.success ? 'online' : 'offline';
      
      // Only update database if status has changed
      if (camera.status !== newStatus) {
        console.log(`[Camera Monitor] Camera ${camera.id} (${camera.name}) status changed: ${camera.status} -> ${newStatus}`);
        
        await storage.updateCamera(camera.id, {
          status: newStatus,
          lastSeen: healthResult.success ? new Date() : camera.lastSeen
        });
      }
      
      return healthResult;
    } catch (error) {
      console.error(`[Camera Monitor] Error checking camera ${camera.id}:`, error);
      return {
        cameraId: camera.id,
        success: false,
        status: 'error',
        message: 'Monitor check failed',
        error: error.message
      };
    }
  }
  
  async checkSingleCamera(cameraId) {
    try {
      const camera = await storage.getCamera(cameraId);
      
      if (!camera) {
        return {
          success: false,
          status: 'error',
          message: 'Camera not found'
        };
      }
      
      const result = await this.checkAndUpdateCamera(camera);
      return result;
    } catch (error) {
      console.error(`[Camera Monitor] Error checking single camera ${cameraId}:`, error);
      return {
        success: false,
        status: 'error',
        message: 'Check failed',
        error: error.message
      };
    }
  }
  
  getHealthResult(cameraId) {
    return this.healthResults.get(cameraId) || null;
  }
  
  getAllHealthResults() {
    return Object.fromEntries(this.healthResults);
  }
}

module.exports = new CameraMonitor();
