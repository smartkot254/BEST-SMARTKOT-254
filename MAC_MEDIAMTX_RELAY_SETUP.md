# Mac MediaMTX Relay Setup Guide

## Overview
You've successfully installed MediaMTX on your Mac via Homebrew! This guide will help you configure it to relay your Uniview camera stream to your VPS at 146.190.230.202.

**Architecture:**
```
Camera (192.168.3.101) → MediaMTX (Mac) → VPS (146.190.230.202) → SmartKot
```

**Benefits of using MediaMTX:**
- ✅ More reliable than FFmpeg alone
- ✅ Built-in retry logic
- ✅ Web UI for monitoring
- ✅ Supports multiple protocols
- ✅ Lower resource usage

---

## Current Status

From your screenshots, I can see:
- ✅ MediaMTX is installed via Homebrew
- ✅ MediaMTX binary is at `/usr/local/opt/mediamtx/bin/mediamtx`
- ✅ Config file location: `/usr/local/etc/mediamtx/mediamtx.yml`
- ❌ FFmpeg path needs to be configured

---

## Step 1: Locate Your FFmpeg Installation

Since you installed FFmpeg via Homebrew, let's find it:

```bash
# Find FFmpeg path
which ffmpeg

# If not found, check Homebrew path
ls -la /usr/local/opt/ffmpeg/bin/ffmpeg
ls -la /opt/homebrew/bin/ffmpeg
```

Most likely it's at:
- Intel Mac: `/usr/local/bin/ffmpeg`
- Apple Silicon Mac: `/opt/homebrew/bin/ffmpeg`

---

## Step 2: Configure MediaMTX

Copy the pre-configured file from this project:

```bash
# Copy the ready-to-use configuration
cp mac-mediamtx-config.yml ~/mediamtx.yml

# Secure the file (protect plaintext credentials)
chmod 600 ~/mediamtx.yml
```

If you need to customize it, edit the file:

```bash
nano ~/mediamtx.yml
```

**Key Configuration Points:**

1. **FFmpeg Path:** Change `/usr/local/bin/ffmpeg` to your actual FFmpeg path from Step 1
   - Intel Mac: `/usr/local/bin/ffmpeg`
   - Apple Silicon: `/opt/homebrew/bin/ffmpeg`

2. **Camera Password:** Use single quotes to handle special characters correctly
   - Correct: `'rtsp://admin:SmartKOT&2025@192.168.3.101:554/...'`
   - Wrong: `rtsp://admin:SmartKOT!2025@...` (changes the password!)

3. **VPS IP:** Verify it's `146.190.230.202` (your actual VPS)

**Important Security Note:**
- The config file contains your camera password in plaintext
- We've set file permissions to 600 (only you can read it)
- Consider creating a dedicated camera user with limited permissions

Save and exit (Ctrl+X, Y, Enter if you edited the file)

---

## Step 3: Start MediaMTX

**Choose ONE method below:**

### Option A: Run in Foreground (Recommended for Testing)

This lets you see logs in real-time and debug issues easily:

```bash
cd ~
mediamtx ~/mediamtx.yml
```

You should see:
```
2025/11/01 14:29:59 INF MediaMTX v1.15.3
2025/11/01 14:29:59 INF [path court01] runOnReady command started
2025/11/01 14:29:59 INF [path court01] ready: 3 tracks (H265, G711)
```

Press `Ctrl+C` to stop when done testing.

### Option B: Run as Background Service (For 24/7 Operation)

**Important:** Homebrew's service reads config from a different location!

```bash
# Step 1: Copy your config to Homebrew's expected location
sudo cp ~/mediamtx.yml /usr/local/etc/mediamtx/mediamtx.yml

# Step 2: Secure it
sudo chmod 600 /usr/local/etc/mediamtx/mediamtx.yml

# Step 3: Start the service
brew services start mediamtx

# Step 4: Check status
brew services list | grep mediamtx

# Step 5: View logs
tail -f /usr/local/var/log/mediamtx.log
# OR for Apple Silicon:
tail -f /opt/homebrew/var/log/mediamtx.log
```

**To update config later:**
```bash
# Edit the Homebrew config directly
sudo nano /usr/local/etc/mediamtx/mediamtx.yml

# Then restart
brew services restart mediamtx
```

---

## Step 4: Understanding the Configuration

The provided `mac-mediamtx-config.yml` is properly formatted and ready to use. Here's what it does:

```yaml
paths:
  court01:
    # Pull from camera (single quotes handle special characters)
    source: 'rtsp://admin:SmartKOT&2025@192.168.3.101:554/Streaming/Channels/101'
    sourceProtocol: rtsp
    sourceOnDemand: no
    
    # Push to VPS when source is ready
    runOnReady: /usr/local/bin/ffmpeg -re -rtsp_transport tcp -i 'rtsp://admin:SmartKOT&2025@192.168.3.101:554/Streaming/Channels/101' -c:v copy -c:a aac -f flv rtmp://146.190.230.202:5000/live/court01
    
    # Auto-restart if connection drops
    runOnReadyRestart: yes
```

**Key Points:**
- Single quotes around RTSP URLs preserve special characters like `&`
- `sourceOnDemand: no` keeps the stream always active
- `runOnReadyRestart: yes` automatically reconnects if it fails
```

---

## Step 5: Verify Everything is Working

### Check 1: MediaMTX Web Interface

Open in browser:
```
http://localhost:9997
```

You should see MediaMTX API status.

### Check 2: VPS is Receiving Stream

SSH to your VPS:
```bash
ssh root@146.190.230.202
curl http://localhost:1985/api/v1/streams/
```

You should see `court01` stream listed!

### Check 3: Play Stream from VPS

On your Mac, open VLC:
- File → Open Network
- URL: `http://146.190.230.202:8080/live/court01.m3u8`
- Click Play

You should see your camera feed! 🎉

---

## Step 6: Add Camera to SmartKot

Now that your stream is flowing to the VPS:

1. **Open SmartKot dashboard**
2. **Go to Cameras page**
3. **Click "Add Camera"**
4. **Fill in details:**
   - Name: `Court 1 - Main View`
   - RTSP URL: `rtsp://admin:SmartKOT&2025@192.168.3.101:554/Streaming/Channels/101`
   - Location: `Court 1`
   - **Stream Mode:** VPS
   - **VPS Stream URL:** `http://146.190.230.202:8080/live/court01.m3u8`
5. **Click "Test Connection"** (should work!)
6. **Click "Add Camera"**

Your camera should now appear in the dashboard with live video! ✅

---

## Auto-Start on Mac Boot

To make MediaMTX start automatically when your Mac boots:

```bash
# Enable auto-start
brew services start mediamtx

# Check it's running
brew services list | grep mediamtx
```

---

## Troubleshooting

### MediaMTX won't start - "ffmpeg executable file not found in $PATH"

Fix the FFmpeg path in your config:

```bash
# Find FFmpeg
which ffmpeg

# Update mediamtx.yml with the correct path
nano ~/mediamtx.yml
```

### Stream shows in MediaMTX but not on VPS

Check VPS firewall:
```bash
ssh root@146.190.230.202
ufw status
```

Make sure port 5000 (RTMP) is open:
```bash
ufw allow 5000/tcp
```

### "Connection refused" to VPS

Verify SRS is running on VPS:
```bash
ssh root@146.190.230.202
systemctl status srs
```

If not running:
```bash
systemctl start srs
```

### High CPU usage on Mac

Lower the video quality in the FFmpeg command:

```yaml
runOnReady: /usr/local/bin/ffmpeg -re -rtsp_transport tcp -i 'rtsp://admin:SmartKOT&2025@192.168.3.101:554/Streaming/Channels/101' -c:v libx264 -preset ultrafast -b:v 1000k -c:a aac -f flv rtmp://146.190.230.202:5000/live/court01
```

### Password with special characters

The camera password `SmartKOT&2025` contains a special character (`&`):
- Always wrap RTSP URLs in single quotes: `'rtsp://admin:SmartKOT&2025@...'`
- This preserves the `&` character correctly
- DO NOT use HTML encoding (`&amp;`) - this will change your password and break authentication

---

## Adding More Cameras

For each additional camera, add a new path in `mediamtx.yml`:

```yaml
paths:
  court01:
    source: 'rtsp://admin:SmartKOT&2025@192.168.3.101:554/Streaming/Channels/101'
    sourceProtocol: rtsp
    sourceOnDemand: no
    runOnReady: /usr/local/bin/ffmpeg -re -rtsp_transport tcp -i 'rtsp://admin:SmartKOT&2025@192.168.3.101:554/Streaming/Channels/101' -c:v copy -c:a aac -f flv rtmp://146.190.230.202:5000/live/court01
    runOnReadyRestart: yes
    
  court02:
    source: 'rtsp://admin:SmartKOT&2025@192.168.3.102:554/Streaming/Channels/101'
    sourceProtocol: rtsp
    sourceOnDemand: no
    runOnReady: /usr/local/bin/ffmpeg -re -rtsp_transport tcp -i 'rtsp://admin:SmartKOT&2025@192.168.3.102:554/Streaming/Channels/101' -c:v copy -c:a aac -f flv rtmp://146.190.230.202:5000/live/court02
    runOnReadyRestart: yes
```

Then restart MediaMTX:
```bash
brew services restart mediamtx
```

---

## Migration to Raspberry Pi (Future)

For 24/7 operation, consider moving from Mac to Raspberry Pi:

**Hardware Needed:**
- Raspberry Pi 4 (4GB RAM): ~$55
- MicroSD Card (32GB): ~$10
- Power Supply: ~$10
- Case: ~$10
**Total: ~$85**

**Setup:**
1. Install Raspberry Pi OS Lite
2. Install MediaMTX: `wget https://github.com/bluenviron/mediamtx/releases/download/v1.15.3/mediamtx_v1.15.3_linux_arm64v8.tar.gz`
3. Copy your `mediamtx.yml` config
4. Enable auto-start

Benefits:
- ✅ Low power consumption (~3W vs Mac's 20-60W)
- ✅ Silent operation
- ✅ Can run 24/7 without tying up your Mac
- ✅ Costs ~$2/month in electricity vs $20-40/month

---

## Summary

**What we've set up:**
1. ✅ MediaMTX installed on Mac via Homebrew
2. ✅ Configuration to pull from Uniview camera
3. ✅ Auto-relay to VPS at 146.190.230.202
4. ✅ VPS converts to HLS for SmartKot
5. ✅ Ready to add camera in SmartKot dashboard

**Next steps:**
1. Fix FFmpeg path in config
2. Start MediaMTX
3. Verify stream reaches VPS
4. Add camera in SmartKot with VPS URL
5. Enjoy live streaming! 🎉

---

## Quick Start Commands

```bash
# 1. Find FFmpeg
which ffmpeg

# 2. Create config
nano ~/mediamtx.yml
# (paste configuration from above)

# 3. Start MediaMTX
mediamtx ~/mediamtx.yml

# 4. In another terminal, check VPS
ssh root@146.190.230.202 "curl http://localhost:1985/api/v1/streams/"

# 5. Test in VLC
# Open: http://146.190.230.202:8080/live/court01.m3u8
```
