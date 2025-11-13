SmartKot Video Core (Phase 1)

SmartKot is a next-generation Padel & Sports Video Intelligence Platform that allows super admins to connect, configure, preview, record, download, and share live video feeds from IP cameras — all built using Replit as the unified frontend, backend, and AI environment.

This version focuses on the video foundation, preparing the system for future AI, analytics, and multi-court management.

🚀 Features (Phase 1)

🔗 Connect and Configure Cameras via RTSP URL

🎥 Preview Live Streams (RTSP → HLS via FFmpeg)

⏺️ Record Streams (save locally in /recordings/)

🎞️ Playback Recordings via web dashboard

⬇️ Download or Share video clips

⚙️ Future-ready hooks for AI (YOLO/OpenCV integration)

🏗️ Project Structure
smartkot/
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── CameraConfig.jsx
│   │   │   ├── Recordings.jsx
│   │   │   └── Settings.jsx
│   │   ├── components/
│   │   │   ├── VideoPlayer.jsx
│   │   │   └── CameraCard.jsx
│   │   └── store/
│   │       └── cameraStore.js
│   └── package.json
│
├── backend/
│   ├── routes/
│   │   ├── cameras.js
│   │   ├── recordings.js
│   ├── services/
│   │   ├── ffmpegService.js
│   │   └── storageService.js
│   ├── models/
│   │   └── cameraModel.js
│   ├── server.js
│   └── package.json
│
├── recordings/
│   └── (auto-saved mp4 files)
│
├── config/
│   ├── env.json
│   ├── camera_config.yaml
│   └── logging.json
│
└── replit.nix

⚙️ Tech Stack
Layer	Technology	Purpose
Frontend	React + TailwindCSS + Zustand	UI + camera management
Backend	Node.js (Express + Socket.io)	APIs, stream management
Video Processing	FFmpeg	RTSP → HLS + recording
Database	SQLite	Store camera and recording metadata
Storage	Local /recordings/ (future: AWS S3 or Supabase)	
Runtime	Replit (Node + Python + FFmpeg)	
🧩 Environment Setup (on Replit)

Clone or Create Project

git clone https://github.com/yourusername/smartkot-video-core.git
cd smartkot-video-core


Replit Environment Config (replit.nix)

{ pkgs }: {
  deps = [
    pkgs.nodejs
    pkgs.python310
    pkgs.ffmpeg
  ];
}


Install Dependencies

cd backend && npm install
cd ../frontend && npm install


Run Application

cd backend && npm start
# in a separate shell
cd frontend && npm start


Access the App
Visit your Replit public URL (e.g. https://smartkot.replit.app) to view dashboard.

🧠 How It Works
1️⃣ Camera Configuration

Super admin enters camera details:

RTSP URL (e.g. rtsp://admin:password@192.168.1.100:554/Streaming/Channels/101/)

Camera name + description
Backend validates and stores camera info.

2️⃣ Live Preview

Backend launches FFmpeg process to transcode RTSP → HLS:

ffmpeg -rtsp_transport tcp -i rtsp://... \
-vcodec libx264 -preset ultrafast -tune zerolatency \
-f hls -hls_time 2 -hls_list_size 3 -hls_flags delete_segments \
./frontend/public/streams/camera_1.m3u8


Frontend displays it via HLS.js player.

3️⃣ Recording

When admin clicks Record, backend starts FFmpeg job:

ffmpeg -i rtsp://... -c copy ./recordings/camera1_2025-10-24.mp4


Each recording has metadata in SQLite.

4️⃣ Playback, Download, Share

Admin can:

View recordings in dashboard

Download clips

Generate share links (short URLs)

🧠 Future Roadmap
Phase	Focus	Description
1	✅ Video Core	Connect, record, playback
2	Club Management	Multi-court setup, roles
3	AI Engine	Ball & player detection, highlights
4	Player Portal	Match replays & analytics
5	Monetization	Subscriptions + M-Pesa
6	Cloud Sync	Auto-upload to AWS/Supabase
🧰 API Endpoints
Method	Endpoint	Description
POST	/api/cameras	Add new camera
GET	/api/cameras	Fetch all cameras
GET	/api/stream/:id	Get live stream URL
POST	/api/recordings/start	Start recording
POST	/api/recordings/stop	Stop recording
GET	/api/recordings	List all recordings
GET	/api/recordings/:id/download	Download clip
🧩 AI Ready Hooks (Phase 3 Prep)

Endpoints already exist for AI integrations:

POST /api/ai/analyze
POST /api/ai/highlight
GET  /api/ai/events

📱 Frontend Preview (Planned UI)

Dashboard — All cameras with live preview cards

Recordings — List, playback, and download past clips

Camera Config — Add or modify camera RTSP links

Settings — System settings & AI integration options

🔒 Authentication (Future)

JWT authentication for:

Super Admin

Club Admin

Viewer Access

🧑‍💻 Contributors

David Ndivo – Product Strategy, Vision, and Systems Design

AI & Replit Co-builders – Code and Infrastructure Setup

📄 License

This project is licensed under the MIT License.
