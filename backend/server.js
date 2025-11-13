require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const cameraRoutes = require('./routes/cameras');
const recordingRoutes = require('./routes/recordings');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const clubRoutes = require('./routes/clubs');
const courtRoutes = require('./routes/courts');
const activityLogsRoutes = require('./routes/activityLogs');
const sessionsRoutes = require('./routes/sessions');
const { generalLimiter } = require('./middleware/rateLimiter');
const { staticFileAuth } = require('./middleware/staticAuth');
const { authMiddleware } = require('./middleware/auth');
const { createManifestRewriter } = require('./middleware/manifestRewriter');
const cameraMonitor = require('./services/cameraMonitor');

const app = express();
const PORT = process.env.PORT || 3001;
const HOST = '0.0.0.0';

app.set('trust proxy', 1);

// Production domains for CORS
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',')
  : [
      'http://localhost:5173', 
      'http://localhost:5000',
      'https://smartkot.irishmedia.co.ke',
      'https://club.irishmedia.co.ke',
      'https://player.irishmedia.co.ke',
      'https://players.irishmedia.co.ke'
    ];

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'SmartKot backend is running' });
});

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "blob:", "http:", "https:"],
      mediaSrc: ["'self'", "blob:", "http:", "https:"],
      connectSrc: ["'self'", "http:", "https:", "ws:", "wss:"]
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS configuration - restrict to trusted domains
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    // Check if origin is in allowed list
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      // In development, be more permissive
      if (process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        console.warn(`[CORS] Blocked request from origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key']
}));

app.use(express.json({ limit: '10mb' }));

// Apply rate limiting to all API routes
app.use('/api', generalLimiter);

// Protected static file serving - requires authentication
// Manifest rewriter must come before static middleware to intercept .m3u8 files
const streamsPath = path.join(__dirname, 'public/streams');
const recordingsPath = path.join(__dirname, 'recordings');
app.use('/streams', staticFileAuth, createManifestRewriter(streamsPath), express.static(streamsPath));
app.use('/recordings', staticFileAuth, createManifestRewriter(recordingsPath), express.static(recordingsPath));

app.use('/api/auth', authRoutes);
app.use('/api/cameras', cameraRoutes);
app.use('/api/recordings', recordingRoutes);
app.use('/api/users', userRoutes);
app.use('/api/clubs', clubRoutes);
app.use('/api/courts', courtRoutes);
app.use('/api/activity-logs', activityLogsRoutes);
app.use('/api/sessions', sessionsRoutes);

// VPS Stream Proxy - PROTECTED: Requires authentication (supports query params for HLS)
app.get('/vps-stream/:streamPath(*)', staticFileAuth, async (req, res) => {
  try {
    const streamPath = req.params.streamPath;
    
    // Extract auth credentials to propagate to rewritten URLs
    const authToken = req.query.token || req.headers['authorization']?.replace('Bearer ', '');
    const authApiKey = req.query.apiKey || req.headers['x-api-key'];
    const authSuffix = authToken ? `?token=${authToken}` : (authApiKey ? `?apiKey=${authApiKey}` : '');
    
    // Build VPS URL with query parameters preserved
    const queryString = new URLSearchParams(req.query).toString();
    const vpsUrl = `http://146.190.230.202:8080/live/${streamPath}${queryString ? '?' + queryString : ''}`;
    
    console.log(`[VPS Proxy] Fetching: ${vpsUrl}`);
    
    // Node.js 18+ has native fetch
    const response = await fetch(vpsUrl);
    
    if (!response.ok) {
      console.log(`[VPS Proxy] Error ${response.status} for ${vpsUrl}`);
      return res.status(response.status).send(`VPS stream not found: ${streamPath}`);
    }
    
    // For .ts video segments, stream binary data directly
    if (streamPath.endsWith('.ts')) {
      const buffer = await response.arrayBuffer();
      res.setHeader('Content-Type', 'video/mp2t');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-cache');
      return res.send(Buffer.from(buffer));
    }
    
    // For .flv, stream binary data directly
    if (streamPath.endsWith('.flv')) {
      const buffer = await response.arrayBuffer();
      res.setHeader('Content-Type', 'video/x-flv');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-cache');
      return res.send(Buffer.from(buffer));
    }
    
    // For m3u8 manifests, rewrite URLs and preserve auth credentials
    if (streamPath.endsWith('.m3u8')) {
      let content = await response.text();
      console.log(`[VPS Proxy] Original manifest:\n${content.substring(0, 200)}`);
      
      // Replace /live/ prefixed URLs with /vps-stream/ and append auth credentials
      content = content.replace(/^\/live\/([\w\-_\.]+\.m3u8[^\s]*)/gm, `/vps-stream/$1${authSuffix}`);
      content = content.replace(/^\/live\/([\w\-_\.]+\.ts[^\s]*)/gm, `/vps-stream/$1${authSuffix}`);
      
      // Replace relative URLs (no leading slash) with /vps-stream/ and append auth credentials
      content = content.replace(/^(?!#|http|\/)([\w\-_\.]+\.m3u8[^\s]*)/gm, `/vps-stream/$1${authSuffix}`);
      content = content.replace(/^(?!#|http|\/)([\w\-_\.]+\.ts[^\s]*)/gm, `/vps-stream/$1${authSuffix}`);
      
      console.log(`[VPS Proxy] Rewritten manifest:\n${content.substring(0, 200)}`);
      
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.send(content);
    }
    
    // For other content types, pass through
    const buffer = await response.arrayBuffer();
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(Buffer.from(buffer));
    
  } catch (error) {
    console.error(`[VPS Proxy Error] ${error.message}`);
    res.status(500).send('Failed to proxy VPS stream');
  }
});

const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

app.get('*', (req, res) => {
  if (!req.path.startsWith('/api') && !req.path.startsWith('/streams') && !req.path.startsWith('/recordings') && !req.path.startsWith('/health')) {
    const indexPath = path.join(distPath, 'index.html');
    if (require('fs').existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).json({ error: 'Frontend not built. Run npm run build first.' });
    }
  }
});

app.listen(PORT, HOST, () => {
  console.log(`SmartKot server running on http://${HOST}:${PORT}`);
  
  // Start camera health monitoring
  cameraMonitor.start();
  console.log('[Server] Camera health monitoring started');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received, shutting down gracefully');
  cameraMonitor.stop();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('[Server] SIGINT received, shutting down gracefully');
  cameraMonitor.stop();
  process.exit(0);
});
