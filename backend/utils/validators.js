const { body, param, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

const isValidUrl = (url) => {
  try {
    const parsedUrl = new URL(url);
    const validProtocols = ['http:', 'https:', 'rtsp:', 'rtmp:', 'webrtc:'];
    return validProtocols.includes(parsedUrl.protocol);
  } catch {
    return false;
  }
};

const sanitizeUrl = (url) => {
  if (!url || typeof url !== 'string') {
    throw new Error('Invalid URL');
  }
  
  url = url.trim();
  
  if (!isValidUrl(url)) {
    throw new Error('Invalid URL format');
  }
  
  const parsedUrl = new URL(url);
  
  if (parsedUrl.protocol === 'rtsp:' || parsedUrl.protocol === 'rtmp:') {
    const allowedPorts = [554, 1935, 5000, 8554];
    const port = parsedUrl.port ? parseInt(parsedUrl.port) : (parsedUrl.protocol === 'rtsp:' ? 554 : 1935);
    
    if (!allowedPorts.includes(port)) {
      throw new Error(`Invalid port ${port}. Allowed ports: ${allowedPorts.join(', ')}`);
    }
  }
  
  if (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') {
    const allowedPorts = [80, 443, 8080, 8888, 5000];
    const port = parsedUrl.port ? parseInt(parsedUrl.port) : (parsedUrl.protocol === 'https:' ? 443 : 80);
    
    if (!allowedPorts.includes(port)) {
      throw new Error(`Invalid HTTP/HTTPS port ${port}. Allowed ports: ${allowedPorts.join(', ')}`);
    }
  }
  
  if (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Localhost URLs not allowed in production');
    }
  }
  
  return url;
};

const validateVpsUrl = (url) => {
  if (!url || typeof url !== 'string') {
    throw new Error('Invalid VPS URL');
  }
  
  url = url.trim();
  
  // Accept WebRTC URLs (webrtc://...), HLS URLs (.m3u8), or FLV URLs (.flv)
  const isWebRtc = url.startsWith('webrtc://');
  const isHls = url.endsWith('.m3u8');
  const isFlv = url.endsWith('.flv');
  const isHttp = url.startsWith('http://') || url.startsWith('https://');
  
  if (!isWebRtc && !isHls && !isFlv && !isHttp) {
    throw new Error('VPS URL must be a WebRTC URL (webrtc://...) or HLS URL (.m3u8)');
  }
  
  // WebRTC URLs are valid as-is, HTTP/HTTPS URLs need further validation
  if (isWebRtc) {
    return url;
  }
  
  return sanitizeUrl(url);
};

// Keep old function for backward compatibility
const validateHlsUrl = validateVpsUrl;

const cameraValidators = {
  create: [
    body('name').trim().notEmpty().isLength({ min: 1, max: 100 }).withMessage('Name must be 1-100 characters'),
    body('location').optional().trim().isLength({ max: 200 }).withMessage('Location must be max 200 characters'),
    body('clubId').trim().notEmpty().withMessage('Club ID is required'),
    body('courtId').trim().notEmpty().withMessage('Court ID is required'),
    body('rtspUrl').optional().trim().custom((value, { req }) => {
      // RTSP is required for local mode, optional for VPS mode
      if (req.body.streamMode === 'local' && (!value || value === 'n/a')) {
        throw new Error('RTSP URL is required for local mode');
      }
      if (value && value !== 'n/a') {
        sanitizeUrl(value);
      }
      return true;
    }).withMessage('Invalid RTSP URL'),
    body('streamMode').optional().isIn(['local', 'vps']).withMessage('Stream mode must be local or vps'),
    body('vpsStreamUrl').optional().custom((value, { req }) => {
      if (req.body.streamMode === 'vps' && value) {
        validateVpsUrl(value);
      }
      return true;
    }).withMessage('Invalid VPS stream URL - must be webrtc://... or end with .m3u8'),
    body('vpsPushEndpoint').optional().trim().isLength({ max: 500 }).withMessage('VPS push endpoint too long'),
    handleValidationErrors
  ],
  update: [
    param('id').trim().notEmpty().matches(/^[a-zA-Z0-9_-]+$/).withMessage('Invalid camera ID'),
    body('name').optional().trim().isLength({ min: 1, max: 100 }).withMessage('Name must be 1-100 characters'),
    body('location').optional().trim().isLength({ max: 200 }).withMessage('Location must be max 200 characters'),
    body('clubId').optional().trim().notEmpty().withMessage('Club ID cannot be empty if provided'),
    body('courtId').optional().trim().notEmpty().withMessage('Court ID cannot be empty if provided'),
    body('rtspUrl').optional().trim().custom((value) => {
      if (value && value !== 'n/a') sanitizeUrl(value);
      return true;
    }).withMessage('Invalid RTSP URL'),
    body('streamMode').optional().isIn(['local', 'vps']).withMessage('Stream mode must be local or vps'),
    body('vpsStreamUrl').optional().custom((value) => {
      if (value) validateVpsUrl(value);
      return true;
    }).withMessage('Invalid VPS stream URL - must be webrtc://... or end with .m3u8'),
    body('vpsPushEndpoint').optional().trim().isLength({ max: 500 }).withMessage('VPS push endpoint too long'),
    handleValidationErrors
  ],
  delete: [
    param('id').trim().notEmpty().matches(/^[a-zA-Z0-9_-]+$/).withMessage('Invalid camera ID'),
    handleValidationErrors
  ]
};

const streamValidators = {
  start: [
    body('cameraId').trim().notEmpty().matches(/^[a-zA-Z0-9_-]+$/).withMessage('Invalid camera ID'),
    handleValidationErrors
  ],
  stop: [
    body('cameraId').trim().notEmpty().matches(/^[a-zA-Z0-9_-]+$/).withMessage('Invalid camera ID'),
    handleValidationErrors
  ]
};

const recordingValidators = {
  start: [
    body('cameraId').trim().notEmpty().matches(/^[a-zA-Z0-9_-]+$/).withMessage('Invalid camera ID'),
    body('rtspUrl').trim().notEmpty().custom((value) => {
      sanitizeUrl(value);
      return true;
    }).withMessage('Invalid RTSP URL'),
    body('cameraName').trim().notEmpty().isLength({ min: 1, max: 100 }).withMessage('Camera name must be 1-100 characters'),
    handleValidationErrors
  ],
  stop: [
    body('cameraId').trim().notEmpty().matches(/^[a-zA-Z0-9_-]+$/).withMessage('Invalid camera ID'),
    handleValidationErrors
  ]
};

module.exports = {
  cameraValidators,
  streamValidators,
  recordingValidators,
  sanitizeUrl,
  validateHlsUrl,
  validateVpsUrl,
  isValidUrl,
  handleValidationErrors
};
