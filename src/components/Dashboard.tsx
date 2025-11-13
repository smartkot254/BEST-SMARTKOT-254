import { Link } from 'react-router-dom';
import { useStore } from '../lib/store';
import { Video, Activity, HardDrive, AlertCircle, Square, Eye, EyeOff, Loader2, Download, StopCircle } from 'lucide-react';
import { VideoPlayer } from './VideoPlayer';

export function Dashboard() {
  const cameras = useStore((state) => state.cameras);
  const recordings = useStore((state) => state.recordings);
  const startRecording = useStore((state) => state.startRecording);
  const stopRecording = useStore((state) => state.stopRecording);
  const startStream = useStore((state) => state.startStream);
  const stopStream = useStore((state) => state.stopStream);

  const onlineCameras = cameras.filter((cam) => cam.status === 'online').length;
  const recordingCameras = cameras.filter((cam) => cam.isRecording).length;
  const totalStorage = recordings.reduce((sum, rec) => sum + rec.fileSize, 0);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const toggleRecording = (cameraId: string, isRecording: boolean) => {
    if (isRecording) {
      stopRecording(cameraId);
    } else {
      startRecording(cameraId);
    }
  };

  const toggleStream = (camera: any) => {
    if (camera.isStreaming) {
      stopStream(camera.id);
    } else {
      startStream(camera.id);
    }
  };

  const handleDownloadRecording = async (cameraId: string, cameraName: string) => {
    try {
      // Find the most recent recording for this camera
      const cameraRecordings = recordings
        .filter(rec => rec.cameraId === cameraId)
        .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
      
      if (cameraRecordings.length === 0) {
        alert(`No recordings available for ${cameraName}`);
        return;
      }
      
      const latestRecording = cameraRecordings[0];
      
      // Trigger download
      const downloadUrl = `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/recordings/download/${latestRecording.id}`;
      window.open(downloadUrl, '_blank');
    } catch (error) {
      console.error('[Download] Error downloading recording:', error);
      alert('Failed to download recording');
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Stats */}
      <div>
        <h2 className="text-gray-900 mb-4">System Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-xl border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-600">Total Cameras</span>
              <Video className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-gray-900">{cameras.length}</div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-600">Online</span>
              <Activity className="w-5 h-5 text-green-600" />
            </div>
            <div className="text-gray-900">{onlineCameras}</div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-600">Recording</span>
              <div className="w-5 h-5 rounded-full bg-red-600 animate-pulse" />
            </div>
            <div className="text-gray-900">{recordingCameras}</div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-600">Storage Used</span>
              <HardDrive className="w-5 h-5 text-purple-600" />
            </div>
            <div className="text-gray-900">{formatBytes(totalStorage)}</div>
          </div>
        </div>
      </div>

      {/* Camera Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-gray-900">Live Cameras</h3>
          <Link
            to="/cameras"
            className="text-blue-600 hover:text-blue-700 text-sm"
          >
            Manage Cameras →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cameras.map((camera) => (
            <div key={camera.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Video Preview Area */}
              <div className="relative aspect-video bg-gray-900 flex items-center justify-center">
                {camera.streamUrl ? (
                  <>
                    <VideoPlayer streamUrl={camera.streamUrl} className="w-full h-full" />
                    {camera.isRecording && (
                      <div className="absolute top-3 left-3 flex items-center gap-2 bg-red-600 text-white px-3 py-1.5 rounded-full text-sm z-10">
                        <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                        REC
                      </div>
                    )}
                    <div className="absolute top-3 right-3 w-2 h-2 rounded-full bg-green-500 z-10" />
                  </>
                ) : camera.status === 'online' ? (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900" />
                    <div className="relative z-10 text-gray-400 text-center">
                      <Video className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">Stream Stopped</p>
                      <p className="text-xs">{camera.resolution} @ {camera.fps}fps</p>
                      <button
                        onClick={() => toggleStream(camera)}
                        disabled={camera.isLoadingStream}
                        className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 justify-center"
                      >
                        {camera.isLoadingStream && <Loader2 className="w-4 h-4 animate-spin" />}
                        {camera.isLoadingStream ? 'Starting...' : 'Start Stream'}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-gray-500 text-center">
                    <AlertCircle className="w-12 h-12 mx-auto mb-2" />
                    <p className="text-sm">Offline</p>
                  </div>
                )}
              </div>

              {/* Camera Info */}
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="text-gray-900">{camera.name}</h4>
                    <p className="text-gray-500 text-sm">{camera.location}</p>
                  </div>
                  {camera.status === 'online' && (
                    <div className="flex gap-2">
                      {/* Stop Stream Button - shown when streaming */}
                      {camera.isStreaming && (
                        <button
                          onClick={() => stopStream(camera.id)}
                          disabled={camera.isLoadingStream}
                          className="p-2 rounded-lg transition-colors bg-orange-100 text-orange-600 hover:bg-orange-200 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Stop Stream"
                        >
                          {camera.isLoadingStream ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <StopCircle className="w-4 h-4" />
                          )}
                        </button>
                      )}
                      
                      {/* Start/View Stream Button */}
                      <button
                        onClick={() => toggleStream(camera)}
                        disabled={camera.isLoadingStream}
                        className={`p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                          camera.isStreaming
                            ? 'bg-green-100 text-green-600 hover:bg-green-200'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                        title={camera.isStreaming ? 'Viewing Stream' : 'Start Stream'}
                      >
                        {camera.isLoadingStream ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : camera.isStreaming ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>
                      
                      {/* Recording Button - with REC label */}
                      <button
                        onClick={() => toggleRecording(camera.id, camera.isRecording)}
                        disabled={camera.isLoadingRecording}
                        className={`px-3 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 ${
                          camera.isRecording
                            ? 'bg-red-100 text-red-600 hover:bg-red-200'
                            : 'bg-red-50 text-red-600 hover:bg-red-100'
                        }`}
                        title={camera.isRecording ? 'Stop Recording' : 'Start Recording'}
                      >
                        {camera.isLoadingRecording ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : camera.isRecording ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current" />
                            <span className="text-xs font-medium">STOP</span>
                          </>
                        ) : (
                          <>
                            <div className="w-2 h-2 rounded-full bg-red-600" />
                            <span className="text-xs font-medium">REC</span>
                          </>
                        )}
                      </button>
                      
                      {/* Download Latest Recording Button */}
                      <button
                        onClick={() => handleDownloadRecording(camera.id, camera.name)}
                        className="p-2 rounded-lg transition-colors bg-purple-100 text-purple-600 hover:bg-purple-200"
                        title="Download Latest Recording"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {cameras.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Video className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <h3 className="text-gray-900 mb-2">No cameras configured</h3>
            <p className="text-gray-500 mb-4">Add your first camera to start monitoring</p>
            <Link
              to="/cameras"
              className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Add Camera
            </Link>
          </div>
        )}
      </div>

      {/* Recent Recordings */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-gray-900">Recent Recordings</h3>
          <Link
            to="/recordings"
            className="text-blue-600 hover:text-blue-700 text-sm"
          >
            View All →
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {recordings.slice(0, 5).map((recording, index) => (
            <div
              key={recording.id}
              className={`p-4 flex items-center justify-between ${
                index !== 0 ? 'border-t border-gray-200' : ''
              }`}
            >
              <div className="flex items-center gap-4">
                <img
                  src={recording.thumbnail}
                  alt={recording.cameraName}
                  className="w-24 h-14 object-cover rounded"
                />
                <div>
                  <p className="text-gray-900">{recording.cameraName}</p>
                  <p className="text-gray-500 text-sm">
                    {new Date(recording.startTime).toLocaleString()} • {Math.round(recording.duration / 60)} min
                  </p>
                </div>
              </div>
              <div className="text-gray-500 text-sm">{formatBytes(recording.fileSize)}</div>
            </div>
          ))}
          {recordings.length === 0 && (
            <div className="p-12 text-center">
              <HardDrive className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-500">No recordings yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
