const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const util = require('util');
const execFilePromise = util.promisify(execFile);

const activeStreams = new Map();
const activeRecordings = new Map();

function sanitizeCameraId(cameraId) {
  if (!cameraId || typeof cameraId !== 'string') {
    throw new Error('Invalid camera ID');
  }
  const sanitized = cameraId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (sanitized.length === 0 || sanitized !== cameraId) {
    throw new Error('Camera ID contains invalid characters');
  }
  return sanitized;
}

function sanitizeFilename(name) {
  if (!name || typeof name !== 'string') {
    throw new Error('Invalid filename');
  }
  return name
    .replace(/[^a-zA-Z0-9_\s-]/g, '')
    .replace(/\s+/g, '_')
    .substring(0, 100);
}

class FFmpegService {
  startStream(cameraId, rtspUrl, streamMode = 'local', vpsStreamUrl = null) {
    const safeCameraId = sanitizeCameraId(cameraId);
    
    if (activeStreams.has(safeCameraId)) {
      console.log(`Stream already active for camera ${safeCameraId}`);
      return;
    }

    if (streamMode === 'vps' && vpsStreamUrl) {
      console.log(`Using VPS relay mode for camera ${safeCameraId}`);
      console.log(`VPS Stream URL: ${vpsStreamUrl}`);
      
      activeStreams.set(safeCameraId, { mode: 'vps', url: vpsStreamUrl });
      
      return {
        streamUrl: vpsStreamUrl,
        cameraId: safeCameraId,
        mode: 'vps'
      };
    }

    const outputPath = path.join(__dirname, '../public/streams', `camera_${safeCameraId}.m3u8`);
    const outputDir = path.dirname(outputPath);
    
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const command = ffmpeg(rtspUrl)
      .inputOptions([
        '-rtsp_transport', 'tcp',
        '-analyzeduration', '1000000',
        '-probesize', '1000000'
      ])
      .outputOptions([
        '-vcodec', 'libx264',
        '-preset', 'ultrafast',
        '-tune', 'zerolatency',
        '-f', 'hls',
        '-hls_time', '2',
        '-hls_list_size', '3',
        '-hls_flags', 'delete_segments',
        '-start_number', '0'
      ])
      .output(outputPath)
      .on('start', (commandLine) => {
        console.log(`Started stream for camera ${safeCameraId}`);
        console.log('FFmpeg command:', commandLine);
      })
      .on('error', (err) => {
        console.error(`Stream error for camera ${safeCameraId}:`, err.message);
        activeStreams.delete(safeCameraId);
      })
      .on('end', () => {
        console.log(`Stream ended for camera ${safeCameraId}`);
        activeStreams.delete(safeCameraId);
      });

    command.run();
    activeStreams.set(safeCameraId, command);

    return {
      streamUrl: `/streams/camera_${safeCameraId}.m3u8`,
      cameraId: safeCameraId,
      mode: 'local'
    };
  }

  stopStream(cameraId) {
    const safeCameraId = sanitizeCameraId(cameraId);
    const streamData = activeStreams.get(safeCameraId);
    if (streamData) {
      if (streamData.mode === 'vps') {
        activeStreams.delete(safeCameraId);
        console.log(`Stopped VPS stream for camera ${safeCameraId}`);
        return true;
      }
      
      streamData.kill('SIGKILL');
      activeStreams.delete(safeCameraId);
      
      const m3u8Path = path.join(__dirname, '../public/streams', `camera_${safeCameraId}.m3u8`);
      if (fs.existsSync(m3u8Path)) {
        fs.unlinkSync(m3u8Path);
      }
      
      console.log(`Stopped stream for camera ${safeCameraId}`);
      return true;
    }
    return false;
  }

  isStreamActive(cameraId) {
    const safeCameraId = sanitizeCameraId(cameraId);
    return activeStreams.has(safeCameraId);
  }

  startRecording(cameraId, rtspUrl, cameraName) {
    const safeCameraId = sanitizeCameraId(cameraId);
    const safeCameraName = sanitizeFilename(cameraName);
    
    if (activeRecordings.has(safeCameraId)) {
      throw new Error(`Recording already active for camera ${safeCameraId}`);
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${safeCameraName}_${timestamp}.mp4`;
    const outputPath = path.join(__dirname, '../recordings', filename);
    const outputDir = path.dirname(outputPath);
    
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const command = ffmpeg(rtspUrl)
      .inputOptions([
        '-rtsp_transport', 'tcp'
      ])
      .outputOptions([
        '-c', 'copy',
        '-f', 'mp4'
      ])
      .output(outputPath)
      .on('start', (commandLine) => {
        console.log(`Started recording for camera ${safeCameraId}`);
      })
      .on('error', (err) => {
        console.error(`Recording error for camera ${safeCameraId}:`, err.message);
        activeRecordings.delete(safeCameraId);
      })
      .on('end', () => {
        console.log(`Recording ended for camera ${safeCameraId}`);
        activeRecordings.delete(safeCameraId);
      });

    command.run();
    
    const recordingData = {
      command,
      filename,
      outputPath,
      startTime: new Date().toISOString(),
      cameraId: safeCameraId,
      cameraName: safeCameraName
    };
    
    activeRecordings.set(safeCameraId, recordingData);

    return recordingData;
  }

  stopRecording(cameraId) {
    const safeCameraId = sanitizeCameraId(cameraId);
    const recording = activeRecordings.get(safeCameraId);
    if (recording) {
      recording.command.kill('SIGINT');
      
      const endTime = new Date().toISOString();
      const duration = Math.floor((new Date(endTime) - new Date(recording.startTime)) / 1000);
      
      let fileSize = 0;
      if (fs.existsSync(recording.outputPath)) {
        const stats = fs.statSync(recording.outputPath);
        fileSize = stats.size;
      }

      activeRecordings.delete(safeCameraId);

      return {
        cameraId: recording.cameraId,
        cameraName: recording.cameraName,
        startTime: recording.startTime,
        endTime,
        duration,
        fileSize,
        filePath: `/recordings/${recording.filename}`,
        filename: recording.filename
      };
    }
    return null;
  }

  isRecording(cameraId) {
    const safeCameraId = sanitizeCameraId(cameraId);
    return activeRecordings.has(safeCameraId);
  }

  getRecordings() {
    const recordingsDir = path.join(__dirname, '../recordings');
    
    if (!fs.existsSync(recordingsDir)) {
      return [];
    }

    const files = fs.readdirSync(recordingsDir);
    return files
      .filter(file => file.endsWith('.mp4'))
      .map(file => {
        const stats = fs.statSync(path.join(recordingsDir, file));
        return {
          filename: file,
          filePath: `/recordings/${file}`,
          fileSize: stats.size,
          createdAt: stats.birthtime
        };
      });
  }

  async verifyHlsUrl(hlsUrl) {
    try {
      console.log(`[HLS Verify] Testing HLS URL: ${hlsUrl}`);
      
      const args = [
        '-v', 'quiet',
        '-print_format', 'json',
        '-show_streams',
        '-show_format',
        hlsUrl
      ];
      
      const { stdout, stderr } = await execFilePromise('ffprobe', args, { timeout: 10000 });
      
      if (stderr && stderr.includes('error')) {
        console.error(`[HLS Verify] Error output:`, stderr);
        throw new Error('Failed to connect to HLS stream');
      }
      
      const probeData = JSON.parse(stdout);
      
      if (!probeData.streams || probeData.streams.length === 0) {
        throw new Error('No video streams found in HLS URL');
      }
      
      const videoStream = probeData.streams.find(s => s.codec_type === 'video');
      
      if (!videoStream) {
        throw new Error('No video stream found in HLS feed');
      }
      
      console.log(`[HLS Verify] Successfully verified HLS URL`);
      
      return {
        success: true,
        streamInfo: {
          video: {
            codec: videoStream.codec_name,
            width: videoStream.width,
            height: videoStream.height,
            fps: videoStream.r_frame_rate,
          },
          format: probeData.format?.format_name,
        }
      };
    } catch (error) {
      console.error(`[HLS Verify] Verification failed:`, error.message);
      
      return {
        success: false,
        error: 'Failed to connect to HLS stream',
        details: 'Unable to access VPS stream URL. Check that the VPS is running and the URL is correct.',
      };
    }
  }

  async verifyRtspUrl(rtspUrl) {
    try {
      console.log(`[FFmpeg Verify] Testing RTSP URL: ${rtspUrl.substring(0, 20)}...`);
      
      const args = [
        '-v', 'quiet',
        '-print_format', 'json',
        '-show_streams',
        '-show_format',
        '-rtsp_transport', 'tcp',
        '-analyzeduration', '5000000',
        '-probesize', '5000000',
        rtspUrl
      ];
      
      const { stdout, stderr } = await execFilePromise('ffprobe', args, { timeout: 10000 });
      
      if (stderr && stderr.includes('error')) {
        console.error(`[FFmpeg Verify] Error output:`, stderr);
        throw new Error('Failed to connect to RTSP stream');
      }
      
      const probeData = JSON.parse(stdout);
      
      if (!probeData.streams || probeData.streams.length === 0) {
        throw new Error('No video streams found');
      }
      
      const videoStream = probeData.streams.find(s => s.codec_type === 'video');
      const audioStream = probeData.streams.find(s => s.codec_type === 'audio');
      
      if (!videoStream) {
        throw new Error('No video stream found in RTSP feed');
      }
      
      console.log(`[FFmpeg Verify] Successfully verified RTSP URL`);
      
      return {
        success: true,
        streamInfo: {
          video: {
            codec: videoStream.codec_name,
            width: videoStream.width,
            height: videoStream.height,
            fps: videoStream.r_frame_rate,
            bitrate: videoStream.bit_rate ? parseInt(videoStream.bit_rate) : null,
          },
          audio: audioStream ? {
            codec: audioStream.codec_name,
            sampleRate: audioStream.sample_rate,
            channels: audioStream.channels,
          } : null,
          duration: probeData.format?.duration ? parseFloat(probeData.format.duration) : null,
          format: probeData.format?.format_name,
        }
      };
    } catch (error) {
      console.error(`[FFmpeg Verify] Verification failed:`, error.message);
      
      const errorOutput = error.stderr || error.message || '';
      let errorMessage = 'Failed to connect to RTSP stream';
      let errorDetails = 'Unable to connect. Check camera IP, port, credentials, and network connectivity.';
      
      if (error.killed || errorOutput.includes('timed out')) {
        errorMessage = 'Connection timeout';
        errorDetails = 'Camera is not responding. Check IP address and network connectivity.';
      } else if (errorOutput.includes('401') || errorOutput.includes('Unauthorized') || errorOutput.includes('authentication')) {
        errorMessage = 'Authentication failed';
        errorDetails = 'Check username and password in RTSP URL (rtsp://user:pass@ip:port/stream)';
      } else if (errorOutput.includes('Connection refused') || errorOutput.includes('ECONNREFUSED')) {
        errorMessage = 'Connection refused';
        errorDetails = 'Camera rejected the connection. Check IP address and port number.';
      } else if (errorOutput.includes('No route to host') || errorOutput.includes('EHOSTUNREACH') || errorOutput.includes('Network is unreachable')) {
        errorMessage = 'Network unreachable';
        errorDetails = 'Camera is not on the network or firewall is blocking access.';
      } else if (errorOutput.includes('Server returned 404 Not Found') || errorOutput.includes('Stream not found')) {
        errorMessage = 'Stream not found';
        errorDetails = 'Check the stream path in your RTSP URL (e.g., /stream1, /live, /h264)';
      } else if (errorOutput.includes('Invalid data found')) {
        errorMessage = 'Invalid stream format';
        errorDetails = 'Camera stream format is not compatible or stream is corrupted.';
      }
      
      return {
        success: false,
        error: errorMessage,
        details: errorDetails,
      };
    }
  }
}

module.exports = new FFmpegService();
