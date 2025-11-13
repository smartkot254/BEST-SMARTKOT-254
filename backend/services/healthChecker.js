const http = require('http');
const https = require('https');
const { URL } = require('url');

class HealthChecker {
  async checkHlsStream(hlsUrl, timeout = 5000) {
    try {
      console.log(`[Health Check] Testing HLS stream: ${hlsUrl}`);
      
      const parsedUrl = new URL(hlsUrl);
      const isHttps = parsedUrl.protocol === 'https:';
      const httpModule = isHttps ? https : http;
      
      return new Promise((resolve) => {
        const request = httpModule.get(hlsUrl, {
          timeout: timeout,
          headers: {
            'User-Agent': 'SmartKot-HealthChecker/1.0',
            'Accept': 'application/vnd.apple.mpegurl,application/x-mpegURL,*/*'
          }
        }, (response) => {
          const { statusCode, headers } = response;
          
          // Consume response data to free up memory
          response.on('data', () => {});
          response.on('end', () => {});
          
          console.log(`[Health Check] Response: ${statusCode} for ${hlsUrl}`);
          
          // 200 OK - stream is available
          if (statusCode === 200) {
            resolve({
              success: true,
              status: 'online',
              statusCode,
              message: 'Stream is available',
              timestamp: new Date().toISOString()
            });
          }
          // 404 Not Found - stream doesn't exist yet
          else if (statusCode === 404) {
            resolve({
              success: false,
              status: 'offline',
              statusCode,
              message: 'Stream not found (camera may not be pushing to VPS)',
              timestamp: new Date().toISOString()
            });
          }
          // Other error codes
          else {
            resolve({
              success: false,
              status: 'error',
              statusCode,
              message: `HTTP ${statusCode} response`,
              timestamp: new Date().toISOString()
            });
          }
        });
        
        request.on('timeout', () => {
          request.destroy();
          console.log(`[Health Check] Timeout for ${hlsUrl}`);
          resolve({
            success: false,
            status: 'timeout',
            message: 'Connection timeout - VPS may be unreachable',
            timestamp: new Date().toISOString()
          });
        });
        
        request.on('error', (error) => {
          console.error(`[Health Check] Error for ${hlsUrl}:`, error.message);
          
          let message = 'Connection failed';
          let status = 'error';
          
          if (error.code === 'ECONNREFUSED') {
            message = 'Connection refused - VPS may be down';
            status = 'offline';
          } else if (error.code === 'ENOTFOUND') {
            message = 'Host not found - check VPS IP address';
            status = 'error';
          } else if (error.code === 'ETIMEDOUT') {
            message = 'Connection timeout';
            status = 'timeout';
          } else if (error.code === 'ECONNRESET') {
            message = 'Connection reset by VPS';
            status = 'offline';
          }
          
          resolve({
            success: false,
            status,
            message,
            error: error.code || error.message,
            timestamp: new Date().toISOString()
          });
        });
      });
    } catch (error) {
      console.error(`[Health Check] Unexpected error:`, error);
      return {
        success: false,
        status: 'error',
        message: 'Health check failed',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
  
  async checkRtspStream(rtspUrl, timeout = 5000) {
    const util = require('util');
    const { execFile } = require('child_process');
    const execFilePromise = util.promisify(execFile);
    
    try {
      console.log(`[Health Check] Testing RTSP stream with ffprobe`);
      
      const args = [
        '-v', 'quiet',
        '-print_format', 'json',
        '-show_streams',
        '-rtsp_transport', 'tcp',
        '-analyzeduration', '1000000',
        '-probesize', '1000000',
        rtspUrl
      ];
      
      await execFilePromise('ffprobe', args, { timeout });
      
      return {
        success: true,
        status: 'online',
        message: 'RTSP stream is accessible',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error(`[Health Check] RTSP check failed:`, error.message);
      
      let message = 'RTSP stream unavailable';
      if (error.killed || error.message.includes('timeout')) {
        message = 'RTSP connection timeout';
      } else if (error.stderr?.includes('401') || error.stderr?.includes('Unauthorized')) {
        message = 'RTSP authentication failed';
      }
      
      return {
        success: false,
        status: 'offline',
        message,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
  
  convertWebRTCtoHLS(url) {
    if (url.startsWith('webrtc://')) {
      const httpUrl = url.replace('webrtc://', 'http://').replace(':8000', ':8080');
      return httpUrl.replace(/\/([^/]+)$/, '/$1.m3u8');
    }
    return url;
  }

  async checkCamera(camera) {
    try {
      console.log(`[Health Check] Checking camera ${camera.id} (${camera.name}) - Mode: ${camera.streamMode}`);
      
      // VPS mode - check HLS stream availability
      if (camera.streamMode === 'vps' && camera.vpsStreamUrl) {
        const healthCheckUrl = this.convertWebRTCtoHLS(camera.vpsStreamUrl);
        console.log(`[Health Check] Converted URL for health check: ${healthCheckUrl}`);
        const result = await this.checkHlsStream(healthCheckUrl);
        return {
          cameraId: camera.id,
          ...result
        };
      }
      
      // Local mode - check RTSP availability
      if (camera.streamMode === 'local' && camera.rtspUrl) {
        const result = await this.checkRtspStream(camera.rtspUrl);
        return {
          cameraId: camera.id,
          ...result
        };
      }
      
      return {
        cameraId: camera.id,
        success: false,
        status: 'error',
        message: 'Invalid camera configuration',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error(`[Health Check] Error checking camera ${camera.id}:`, error);
      return {
        cameraId: camera.id,
        success: false,
        status: 'error',
        message: 'Health check failed',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
}

module.exports = new HealthChecker();
