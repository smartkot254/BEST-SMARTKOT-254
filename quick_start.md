# SmartKot Quick Start Guide

Welcome to SmartKot - your Padel & Sports Video Intelligence Platform! This guide will get you up and running in minutes.

## Table of Contents
1. [First Login](#first-login)
2. [Adding Your First Camera](#adding-your-first-camera)
3. [Viewing Live Streams](#viewing-live-streams)
4. [Recording Video](#recording-video)
5. [Managing Recordings](#managing-recordings)
6. [Troubleshooting](#troubleshooting)

---

## First Login

1. **Navigate to your SmartKot dashboard** (your Replit app URL)
2. **Login credentials:**
   - Username: `admin`
   - Password: `admin123` (change this after first login!)

You'll be redirected to the Dashboard page.

---

## Adding Your First Camera

### Recommended: VPS Mode (Easiest)

If your cameras are already streaming to a VPS relay server (like SRS), use VPS mode:

1. Click **"Add Camera"** button on the Dashboard
2. Fill in the camera details:
   - **Name:** e.g., "Court 1"
   - **Location:** e.g., "WESTLANDS PADEL"
   - **Stream Mode:** Select **"VPS"**
   - **VPS Stream URL:** Enter one of the following formats:
     - WebRTC: `webrtc://YOUR_VPS_IP:8000/live/streamname`
     - HLS: `http://YOUR_VPS_IP:8080/live/streamname.m3u8`
     - FLV: `http://YOUR_VPS_IP:8080/live/streamname.flv`
     - HTTP/HTTPS: Any valid HTTP endpoint to your stream
   - **RTSP URL:** Leave as "n/a" or leave blank (optional for VPS mode)

3. Click **"Add Camera"**

**Note:** If there are any validation errors, you'll see specific error messages explaining exactly what needs to be fixed (e.g., "Invalid VPS stream URL - must be webrtc://... or end with .m3u8").

**Example VPS Camera:**
```
Name: Court 1
Location: WESTLANDS PADEL
Stream Mode: VPS
VPS Stream URL: webrtc://146.190.230.202:8000/live/court01
RTSP URL: n/a
```

### Alternative: Local Mode (Advanced)

For cameras streaming directly via RTSP:

1. Click **"Add Camera"**
2. Fill in the details:
   - **Name:** e.g., "Court 1"
   - **Location:** e.g., "Main Facility"
   - **Stream Mode:** Select **"Local"**
   - **RTSP URL:** `rtsp://camera_ip:554/stream`
   - **VPS Stream URL:** Leave empty

3. Click **"Add Camera"**

---

## Viewing Live Streams

Once a camera is added:

1. **Auto-Load:** Streams load automatically on the Dashboard
2. **Status Indicator:**
   - 🟢 Green badge = Camera online and streaming
   - 🔴 Red badge = Camera offline
3. **Video Player:** HLS video playback with automatic error recovery
4. **Loading States:** Shows spinner while buffering

**Note:** The system automatically checks camera health every 30 seconds.

---

## Recording Video

### Start Recording

1. Find your camera card on the Dashboard
2. Click the **"REC"** button
3. Red dot indicator appears while recording
4. Video is being saved to the backend

### Stop Recording

1. Click the **"STOP"** button (replaces "REC" during recording)
2. Recording automatically saves to the Recordings page
3. Toast notification confirms successful save

**Tip:** Recordings are stored in `backend/recordings/` directory.

---

## Managing Recordings

### View Recordings

1. Click **"Recordings"** in the navigation menu
2. See all saved recordings with:
   - Camera name
   - Recording date/time
   - File size
   - Duration

### Download Recording

1. Click the **"Download"** button on any recording card
2. Video file downloads to your device

### Share Recording

1. Click the **"Share"** button to generate a shareable link
2. Copy and share the link with others

---

## Troubleshooting

### Camera Won't Add - Validation Error

**Problem:** "Validation error: Invalid VPS stream URL"

**Solution:** Ensure your VPS Stream URL is in one of these formats:
- `webrtc://IP:PORT/live/streamname`
- `http://IP:PORT/live/streamname.m3u8`
- `http://IP:PORT/live/streamname.flv`

### Camera Shows Offline

**Problem:** Camera card shows red "offline" badge

**Solutions:**
1. Check camera is actually streaming to VPS
2. Verify VPS server is accessible
3. Test the HLS URL directly in browser: `http://YOUR_VPS_IP:8080/live/streamname.m3u8`
4. Wait 30 seconds for automatic health check update

### Video Won't Play

**Problem:** Black screen or loading spinner won't stop

**Possible Causes:**
1. **HEVC Codec Issue:** Chrome doesn't support HEVC/H.265 codec
   - **Solution:** Configure your camera to output H.264/AVC codec
2. **Network Error:** Stream interrupted
   - **Solution:** Player auto-retries up to 3 times
3. **Invalid URL:** Stream URL is incorrect
   - **Solution:** Verify the URL in camera settings

### RTSP URL Required Error

**Problem:** "RTSP URL is required for local mode"

**Solution:** 
- If using VPS mode, make sure "Stream Mode" is set to **"VPS"**, not "Local"
- If using Local mode, provide a valid RTSP URL: `rtsp://camera_ip:554/stream`

---

## Quick Reference

### Supported URL Formats

| Mode | URL Type | Example |
|------|----------|---------|
| VPS | WebRTC | `webrtc://146.190.230.202:8000/live/court01` |
| VPS | HLS | `http://146.190.230.202:8080/live/court01.m3u8` |
| VPS | FLV | `http://146.190.230.202:8080/live/court01.flv` |
| Local | RTSP | `rtsp://192.168.1.100:554/stream` |

### API Endpoints

- **Health Check:** `GET /health`
- **List Cameras:** `GET /api/cameras`
- **Add Camera:** `POST /api/cameras`
- **Start Recording:** `POST /api/recordings/start`
- **Stop Recording:** `POST /api/recordings/stop`

### Default Ports

- **Frontend (Vite Dev):** 5000
- **Backend (Express):** 3001 (dev), 5000 (production)
- **VPS SRS (WebRTC):** 8000
- **VPS SRS (HLS/FLV):** 8080

---

## Need More Help?

- **Full Setup Guides:** See `CAMERA_SETUP_GUIDE.md` and `VPS_RELAY_SETUP.md`
- **Security:** Check `SECURITY_GUIDE.md`
- **Deployment:** Read `DEPLOYMENT_GUIDE.md`
- **Technical Details:** Review `replit.md`

---

## What's Next?

✅ Add all your cameras  
✅ Test live streaming  
✅ Record your first match  
✅ Share highlights with players  
🚀 Deploy to production  
🔐 Change default passwords  
📊 Monitor camera health  

**Happy Streaming! 🎾**
