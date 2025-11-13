# SmartKot Deployment Guide

## Overview
SmartKot is deployed to **Replit Reserved VM** to support:
- **FFmpeg** for RTSP→HLS video streaming
- **Persistent storage** for video recordings
- **Always-on processes** for continuous camera monitoring

## Deployment Configuration

### Current Setup
- **Type**: Reserved VM (stateful)
- **Build**: `npm run build` (compiles React frontend)
- **Run**: `node backend/server.js` (serves both frontend + API)
- **Port**: 5000 (Replit standard)

### Why Reserved VM?
❌ **Autoscale** - Cannot maintain FFmpeg processes or persistent recordings
❌ **Cloud Run** - No support for long-running video streams
✅ **Reserved VM** - Full stateful support for video infrastructure

## Pre-Deployment Checklist

### 1. Verify FFmpeg Installation
```bash
ffmpeg -version
```
Should show: `ffmpeg version 7.1.1` or higher

### 2. Build Frontend
```bash
npm run build
```
Creates `dist/` folder with compiled React app

### 3. Test Backend
```bash
PORT=5000 node backend/server.js
```
Should output: `SmartKot server running on http://0.0.0.0:5000`

### 4. Verify Built Frontend is Served
```bash
curl http://localhost:5000/ | grep "SmartKot"
```
Should return HTML with "SmartKot Video Management System"

## Deployment Process

### Step 1: Click "Publish" Button
In Replit interface, click the Publish/Deploy button

### Step 2: Select Reserved VM
**IMPORTANT**: Choose "Reserved VM" (NOT Autoscale or Cloud Run)

### Step 3: Review Configuration
Verify deployment settings:
- Build command: `npm run build`
- Run command: `node backend/server.js`
- Deployment type: VM

### Step 4: Deploy
Click "Deploy" and wait for build to complete

### Step 5: Test Live Deployment
1. Visit your deployment URL
2. Add a test camera
3. Start stream to verify FFmpeg works
4. Check recordings are saved

## Troubleshooting

### Issue: "Command finished with error"
**Cause**: Backend crashed during startup
**Solution**: 
1. Check deployment logs for error details
2. Verify frontend was built (`dist/` folder exists)
3. Ensure backend dependencies installed (`cd backend && npm install`)

### Issue: "Frontend not built" Error
**Cause**: `dist/` folder missing
**Solution**: Run `npm run build` before deploying

### Issue: FFmpeg Not Found
**Cause**: FFmpeg not installed in deployment environment
**Solution**: FFmpeg is auto-installed via Nix config - verify `replit.nix` includes FFmpeg

### Issue: Recordings Not Persisting
**Cause**: Using Autoscale deployment (ephemeral storage)
**Solution**: Redeploy using Reserved VM

## Development vs Production

### Local Development
- **Frontend**: Vite dev server on port 5000 (with proxy to backend)
- **Backend**: Express on port 3001
- **Access**: `https://<replit-dev-url>/`

### Production Deployment
- **Single Server**: Express on port 5000 (serves both frontend + API)
- **Static Files**: Pre-built frontend from `dist/`
- **Access**: `https://<deployment-url>/`

## Port Configuration

### Backend Server Logic
```javascript
const PORT = process.env.PORT || 5000;  // Uses env var or defaults to 5000
const HOST = '0.0.0.0';                  // Binds to all interfaces
```

### Development Override
Backend workflow runs with: `PORT=3001 node backend/server.js`

### Deployment Behavior
Replit sets `PORT=5000` automatically in production

## File Structure in Production

```
/
├── dist/                    # Built React app (static files)
├── backend/
│   ├── server.js           # Express server (runs on port 5000)
│   ├── routes/             # API endpoints
│   ├── services/           # FFmpeg integration
│   ├── public/streams/     # HLS segments (.m3u8, .ts)
│   └── recordings/         # MP4 recordings
└── node_modules/           # Dependencies
```

## Monitoring Deployment

### Check Server Health
```bash
curl https://<deployment-url>/health
```
Should return: `{"status":"ok","message":"SmartKot backend is running"}`

### View Live Logs
In Replit deployment interface → Logs tab

### Test API Endpoints
```bash
curl https://<deployment-url>/api/cameras
```

## Performance Notes

### Resource Requirements
- **CPU**: Moderate (FFmpeg encoding)
- **Memory**: ~512MB minimum (higher for multiple streams)
- **Storage**: Grows with recordings (implement cleanup policy)

### Optimization Tips
1. Limit concurrent streams (FFmpeg is CPU-intensive)
2. Implement recording retention policy
3. Use HLS segment cleanup after stream stops
4. Monitor storage usage regularly

## Security Considerations

### CORS Configuration
Backend uses `cors()` middleware for cross-origin requests

### RTSP URLs
Store RTSP credentials securely (not in frontend)

### Static File Access
- `/streams/` - Public (HLS segments)
- `/recordings/` - Public (should add authentication in production)

### Future Improvements
- Add JWT authentication
- Implement role-based access control
- Encrypt RTSP credentials at rest
- Rate limiting for API endpoints
