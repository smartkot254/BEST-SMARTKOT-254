# Camera Setup Guide for SmartKot

## RTSP URL Format

### Standard Format
```
rtsp://username:password@ip_address:port/stream_path
```

### Common Examples

#### Generic IP Camera
```
rtsp://admin:password123@192.168.1.100:554/stream1
```

#### Hikvision Camera
```
rtsp://admin:Admin123@192.168.1.100:554/Streaming/Channels/101
```

#### Dahua Camera
```
rtsp://admin:admin123@192.168.1.100:554/cam/realmonitor?channel=1&subtype=0
```

#### Axis Camera
```
rtsp://root:password@192.168.1.100:554/axis-media/media.amp
```

#### Reolink Camera
```
rtsp://admin:password@192.168.1.100:554/h264Preview_01_main
```

#### TP-Link Camera
```
rtsp://admin:admin@192.168.1.100:554/stream1
```

## URL Components Explained

### Username
- Default admin username (varies by manufacturer)
- Common defaults: `admin`, `root`, `user`
- Check camera documentation or web interface

### Password
- Your camera's RTSP password
- ⚠️ **SECURITY**: Never use default passwords in production!
- Change from defaults like `admin`, `12345`, etc.

### IP Address
- Camera's local network IP (e.g., `192.168.1.100`)
- Find via router admin panel or camera's web interface
- Use static IP or DHCP reservation for reliability

### Port
- Default RTSP port: `554`
- Some cameras use custom ports (check documentation)
- Verify port is open and accessible

### Stream Path
- Camera-specific endpoint path
- Usually `/stream1`, `/h264Preview_01_main`, etc.
- Check camera manual or manufacturer documentation
- Some cameras have multiple paths for different resolutions

## Finding Your Camera's RTSP URL

### Method 1: Camera Documentation
1. Look up your camera model's manual
2. Search for "RTSP URL" or "Streaming URL"
3. Note the exact format required

### Method 2: Camera Web Interface
1. Open camera IP in browser (e.g., `http://192.168.1.100`)
2. Login with admin credentials
3. Navigate to Settings → Network → RTSP
4. Copy the RTSP URL or stream path

### Method 3: Manufacturer's App
1. Install manufacturer's mobile app
2. Connect to camera
3. Check settings for streaming information
4. Look for "RTSP" or "Advanced Settings"

### Method 4: ONVIF Device Manager (Windows)
1. Download ONVIF Device Manager
2. Scan your network for cameras
3. Select your camera and view RTSP URLs
4. Copy the primary stream URL

### Method 5: VLC Media Player Test
1. Open VLC → Media → Open Network Stream
2. Try common RTSP formats for your camera brand
3. Test different stream paths until video appears
4. Copy working URL for SmartKot

## Testing RTSP URLs

### Using VLC Media Player
1. Open VLC
2. Media → Open Network Stream
3. Paste your RTSP URL: `rtsp://user:pass@ip:port/path`
4. Click Play
5. ✅ Video loads = URL is correct
6. ❌ Error = Check credentials, IP, or path

### Using FFmpeg (Command Line)
```bash
ffmpeg -i "rtsp://admin:password@192.168.1.100:554/stream1" -t 5 test.mp4
```
If it creates `test.mp4` successfully, your URL works!

### Using SmartKot
1. Go to Cameras page
2. Click "Add Camera"
3. Enter name and RTSP URL
4. Click "Start Stream" on Dashboard
5. Watch for toast notifications:
   - ✅ "Stream started successfully" = Working!
   - ❌ Error message = Check URL/credentials

## Common Issues & Solutions

### Issue: "Connection Refused"
**Causes:**
- Wrong IP address
- Camera offline
- Firewall blocking port 554

**Solutions:**
- Ping camera IP to verify it's reachable
- Check camera power and network connection
- Disable firewall temporarily to test
- Verify port 554 is open

### Issue: "Authentication Failed"
**Causes:**
- Wrong username or password
- Special characters in password need encoding

**Solutions:**
- Verify credentials in camera web interface
- URL-encode special characters:
  - `@` → `%40`
  - `#` → `%23`
  - `&` → `%26`
  - Space → `%20`

Example with special chars:
```
# Password: Pass@123
rtsp://admin:Pass%40123@192.168.1.100:554/stream1
```

### Issue: "Stream Path Not Found"
**Causes:**
- Incorrect stream path for camera model
- Camera doesn't support RTSP

**Solutions:**
- Check manufacturer documentation
- Try common paths: `/stream1`, `/live`, `/h264`, `/main`
- Test with VLC using different paths
- Verify RTSP is enabled in camera settings

### Issue: "Timeout" or "No Response"
**Causes:**
- Network latency
- Camera overloaded
- Bandwidth limitations

**Solutions:**
- Check network speed between server and camera
- Reduce camera resolution/bitrate
- Limit concurrent streams
- Use wired connection instead of WiFi

## Network Configuration Tips

### Local Network Setup
✅ **Recommended**: Camera and server on same local network
- Faster streaming
- Lower latency
- More reliable

### Remote Camera Access
⚠️ **Advanced**: Camera on different network than server

**Requirements:**
- Port forwarding on camera's router (port 554)
- Public IP or DDNS service
- Strong authentication (change default passwords!)

**Example Remote URL:**
```
rtsp://admin:securePass123@camera.example.com:554/stream1
```

### Firewall Configuration
**Ports to Open:**
- RTSP: 554 (TCP)
- RTP: 5000-65535 (UDP) - for media transport

## Camera Settings for Best Performance

### Resolution
- **720p (1280×720)**: Good balance of quality and bandwidth
- **1080p (1920×1080)**: Higher quality, more bandwidth
- Start with lower resolution, increase if bandwidth allows

### Frame Rate
- **15 fps**: Smooth enough for most monitoring
- **30 fps**: Better for fast motion (sports)
- Higher FPS = more bandwidth and CPU usage

### Bitrate
- **1-2 Mbps**: 720p at 15fps
- **2-4 Mbps**: 1080p at 15fps
- Lower bitrate if streaming over internet or multiple cameras

### Encoding
- **H.264**: Most compatible (recommended)
- **H.265**: Better compression, less compatibility
- FFmpeg handles both formats

## Adding Camera to SmartKot

### Step 1: Prepare RTSP URL
```
rtsp://admin:yourPassword@192.168.1.100:554/stream1
```

### Step 2: Add Camera
1. Navigate to "Cameras" page
2. Click "Add Camera" button
3. Fill in details:
   - **Name**: `Court 1` (or descriptive name)
   - **Location**: `Main Hall` (optional)
   - **RTSP URL**: Your full RTSP URL
4. Click "Add Camera"

### Step 3: Test Stream
1. Go to Dashboard
2. Find your camera card
3. Click "Start Stream"
4. Watch for notifications:
   - Loading spinner appears
   - "Stream started successfully" toast
   - Video player loads with live feed

### Step 4: Test Recording
1. Click "Start Recording"
2. Wait a few seconds
3. Click "Stop Recording"
4. Go to "Recordings" page
5. Find your recording and click "Play"

## Security Best Practices

### 1. Change Default Credentials
❌ Never use: `admin:admin`, `admin:12345`
✅ Use strong passwords: `admin:Secure123Pass!`

### 2. Use Static IPs or DHCP Reservations
Prevents URL from breaking if camera IP changes

### 3. Secure Your Network
- Use WPA3 WiFi encryption
- Separate camera VLAN if possible
- Disable UPnP on router

### 4. Regular Updates
- Update camera firmware
- Check for security patches
- Monitor for vulnerabilities

### 5. Monitor Access Logs
- Check who's accessing streams
- Look for failed authentication attempts
- Investigate suspicious activity

## Multi-Camera Setup

### Example: 4 Court Setup
```
Court 1: rtsp://admin:pass@192.168.1.100:554/stream1
Court 2: rtsp://admin:pass@192.168.1.101:554/stream1
Court 3: rtsp://admin:pass@192.168.1.102:554/stream1
Court 4: rtsp://admin:pass@192.168.1.103:554/stream1
```

### Bandwidth Planning
**Per Camera** (at 1080p, 15fps, H.264):
- Upload: ~2-3 Mbps
- Storage: ~900 MB/hour

**4 Cameras Total**:
- Upload: ~10 Mbps required
- Storage: ~3.6 GB/hour (86 GB/day!)

### Performance Considerations
- Limit concurrent streams based on server capacity
- Use lower resolution for more cameras
- Implement recording schedules (not 24/7)
- Set up automatic cleanup policies

## Manufacturer-Specific Resources

### Hikvision
- Default: `admin:12345` (CHANGE THIS!)
- RTSP Format: `rtsp://ip:554/Streaming/Channels/XYZ`
- Doc: https://www.hikvision.com

### Dahua
- Default: `admin:admin` (CHANGE THIS!)
- RTSP Format: `rtsp://ip:554/cam/realmonitor?channel=X&subtype=Y`
- Doc: https://www.dahuasecurity.com

### Axis
- Default: `root:pass` (CHANGE THIS!)
- RTSP Format: `rtsp://ip:554/axis-media/media.amp`
- Doc: https://www.axis.com

### Reolink
- Default: `admin:` (empty password - CHANGE THIS!)
- RTSP Format: `rtsp://ip:554/h264Preview_01_main`
- Doc: https://reolink.com

## Need Help?

### Camera Not Working?
1. ✅ Verify RTSP URL in VLC first
2. ✅ Check camera is on same network as server
3. ✅ Confirm credentials are correct
4. ✅ Test with simple URL (no special chars)
5. ✅ Review SmartKot backend logs for errors

### Still Having Issues?
- Check camera manufacturer support
- Verify camera model supports RTSP
- Test with different stream quality settings
- Ensure network bandwidth is sufficient
