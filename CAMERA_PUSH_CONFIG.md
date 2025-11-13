# Camera Push Configuration Guide

## Overview
This guide shows you how to configure your Uniview camera to **push** its RTSP stream to your VPS relay server. This works even when your ISP blocks inbound connections.

**What you'll need:**
- ✅ VPS IP address (from VPS_RELAY_SETUP.md)
- ✅ Camera admin access
- ✅ Camera local IP (e.g., 192.168.3.101)

---

## Method 1: Configure via Uniview EZStation (Easiest)

### Step 1: Access Camera Web Interface

1. **Open browser** on your Mac
2. **Go to:** `http://192.168.3.101`
3. **Login:**
   - Username: `admin`
   - Password: `SmartKOT@2025`

### Step 2: Enable RTSP Server

1. **Navigate:** Settings → Network → RTSP
2. **Enable RTSP Server:** ✅ ON
3. **RTSP Port:** 554 (default)
4. **RTSP Authentication:** Digest/Basic
5. **Click:** Apply

### Step 3: Configure Stream Push (if supported)

**Note:** Not all Uniview cameras support automatic RTSP push. If your camera doesn't have this option, use Method 2 (FFmpeg bridge on Mac).

If your camera supports push/relay:

1. **Navigate:** Settings → Event → Video Push
2. **Enable:** ✅ ON
3. **Server Address:** `YOUR_VPS_IP`
4. **Server Port:** `8554`
5. **Stream Path:** `/live/court01` (change "court01" to your camera name)
6. **Protocol:** RTSP
7. **Click:** Apply

---

## Method 2: FFmpeg Bridge on Your Mac (Recommended if Camera Doesn't Support Push)

Since most Uniview cameras don't support automatic push, we'll use a simple FFmpeg command on your Mac to pull from the camera and push to the VPS.

### Step 1: Install FFmpeg on Your Mac

```bash
# Install Homebrew if you haven't
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install FFmpeg
brew install ffmpeg
```

### Step 2: Create Push Script

```bash
# Create scripts folder
mkdir -p ~/smartkot-scripts
cd ~/smartkot-scripts

# Create push script
nano push-camera-to-vps.sh
```

Paste this content:

```bash
#!/bin/bash

# Configuration
CAMERA_IP="192.168.3.101"
CAMERA_PORT="554"
CAMERA_USER="admin"
CAMERA_PASS="SmartKOT@2025"
CAMERA_PATH="/streaming"

VPS_IP="YOUR_VPS_IP"  # Replace with your actual VPS IP
VPS_PORT="8554"
STREAM_NAME="court01"  # Change for each camera

# RTSP URLs
CAMERA_URL="rtsp://${CAMERA_USER}:${CAMERA_PASS}@${CAMERA_IP}:${CAMERA_PORT}${CAMERA_PATH}"
VPS_URL="rtsp://${VPS_IP}:${VPS_PORT}/live/${STREAM_NAME}"

echo "Starting stream relay..."
echo "From: ${CAMERA_IP}"
echo "To: ${VPS_IP}"
echo "Stream: ${STREAM_NAME}"

# Run FFmpeg relay
ffmpeg -rtsp_transport tcp \
  -i "${CAMERA_URL}" \
  -c:v copy \
  -c:a copy \
  -f rtsp \
  -rtsp_transport tcp \
  "${VPS_URL}"
```

**Replace `YOUR_VPS_IP` with your actual VPS IP address!**

Save and exit (Ctrl+X, Y, Enter)

### Step 3: Make Script Executable

```bash
chmod +x push-camera-to-vps.sh
```

### Step 4: Test the Script

```bash
./push-camera-to-vps.sh
```

You should see:
```
Starting stream relay...
From: 192.168.3.101
To: 167.99.123.45
Stream: court01
frame=  123 fps= 25 q=-1.0 size=    1024kB time=00:00:04.92 bitrate=1704.3kbits/s
```

This means it's working! ✅

Press **Ctrl+C** to stop.

---

## Step 5: Auto-Start on Mac Boot (Optional)

### Create LaunchAgent:

```bash
mkdir -p ~/Library/LaunchAgents

cat > ~/Library/LaunchAgents/com.smartkot.camera-relay.plist << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.smartkot.camera-relay</string>
    <key>ProgramArguments</key>
    <array>
        <string>/Users/YOUR_USERNAME/smartkot-scripts/push-camera-to-vps.sh</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/tmp/smartkot-relay.log</string>
    <key>StandardErrorPath</key>
    <string>/tmp/smartkot-relay-error.log</string>
</dict>
</plist>
EOF
```

**Replace `/Users/YOUR_USERNAME/` with your actual username!**

### Load the service:

```bash
launchctl load ~/Library/LaunchAgents/com.smartkot.camera-relay.plist
```

### Check if running:

```bash
launchctl list | grep smartkot
```

### Stop service:

```bash
launchctl unload ~/Library/LaunchAgents/com.smartkot.camera-relay.plist
```

---

## Verify Stream is Working

### Test 1: Check VPS is receiving stream

SSH into your VPS:

```bash
ssh root@YOUR_VPS_IP
curl http://localhost:1985/api/v1/streams/
```

You should see your stream listed!

### Test 2: Play stream in VLC

1. **Open VLC**
2. **File → Open Network**
3. **URL:** `http://YOUR_VPS_IP:8080/live/court01.m3u8`
4. **Click Play**

You should see your camera feed! 🎉

### Test 3: Check in browser

Open: `http://YOUR_VPS_IP:8080/live/court01.m3u8`

Browser will download the .m3u8 file or ask to open in player.

---

## Multiple Cameras

For each additional camera, create a new push script:

```bash
# Copy script
cp push-camera-to-vps.sh push-camera2-to-vps.sh

# Edit new script
nano push-camera2-to-vps.sh
```

Change:
- `CAMERA_IP` to the new camera's IP
- `STREAM_NAME` to a unique name (e.g., "court02", "court03")

Then run:
```bash
./push-camera2-to-vps.sh
```

---

## Troubleshooting

### "Connection refused" error:
- ✅ Check VPS firewall: `ufw status`
- ✅ Check SRS is running: `systemctl status srs`
- ✅ Check VPS IP is correct

### "RTSP authentication failed":
- ✅ Verify camera username/password
- ✅ Test camera URL in VLC first

### Stream stops after a few minutes:
- ✅ Check your Mac didn't go to sleep
- ✅ Check network connectivity
- ✅ Use LaunchAgent to auto-restart

### Video freezes or buffers:
- ✅ Increase HLS fragment size in SRS config
- ✅ Check your upload speed (needs ~2-4 Mbps per camera)
- ✅ Use VPS closer to your location

---

## Summary

**What We Did:**
1. ✅ Camera streams RTSP locally
2. ✅ FFmpeg on your Mac pulls from camera
3. ✅ FFmpeg pushes to VPS via RTSP
4. ✅ VPS converts to HLS
5. ✅ SmartKot displays HLS stream

**Your Mac acts as a simple bridge between camera and VPS!**

---

## Next Steps

Once camera is pushing to VPS:

1. ✅ Add camera in SmartKot dashboard
2. ✅ Use VPS stream URL: `http://YOUR_VPS_IP:8080/live/court01.m3u8`
3. ✅ Enjoy live streaming! 🎉

For production deployment, consider running the bridge script on a Raspberry Pi or small local server instead of your Mac.
