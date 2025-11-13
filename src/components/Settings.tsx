import { Server, HardDrive, Zap, Info } from 'lucide-react';

export function Settings() {
  return (
    <div className="p-6 space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h2 className="text-gray-900">System Information</h2>
        <p className="text-gray-500">View current system configuration and status</p>
      </div>

      {/* Storage Info */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
            <HardDrive className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <h3 className="text-gray-900">Storage Configuration</h3>
            <p className="text-gray-500 text-sm">Recording storage location and settings</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <p className="text-gray-900 font-medium">Storage Path</p>
              <p className="text-gray-500 text-sm">Local directory for recorded videos</p>
            </div>
            <code className="text-sm bg-gray-100 px-3 py-1 rounded">/recordings</code>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <p className="text-gray-900 font-medium">Recording Format</p>
              <p className="text-gray-500 text-sm">Video file format</p>
            </div>
            <span className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded">MP4</span>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <p className="text-gray-900 font-medium">Recording Quality</p>
              <p className="text-gray-500 text-sm">Video encoding method</p>
            </div>
            <span className="text-sm bg-green-100 text-green-700 px-3 py-1 rounded">Original (Stream Copy)</span>
          </div>
        </div>
      </div>

      {/* Streaming Configuration */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="text-gray-900">Streaming Configuration</h3>
            <p className="text-gray-500 text-sm">Live stream playback settings</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <p className="text-gray-900 font-medium">Stream Protocol</p>
              <p className="text-gray-500 text-sm">Video streaming technology</p>
            </div>
            <span className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded">HLS (HTTP Live Streaming)</span>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <p className="text-gray-900 font-medium">HLS Segment Duration</p>
              <p className="text-gray-500 text-sm">Length of each video segment</p>
            </div>
            <span className="text-sm bg-gray-100 px-3 py-1 rounded">2 seconds</span>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <p className="text-gray-900 font-medium">Low Latency Mode</p>
              <p className="text-gray-500 text-sm">Optimize for minimal delay</p>
            </div>
            <span className="text-sm bg-green-100 text-green-700 px-3 py-1 rounded">Enabled (zerolatency)</span>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <p className="text-gray-900 font-medium">Video Codec</p>
              <p className="text-gray-500 text-sm">Streaming encoder</p>
            </div>
            <span className="text-sm bg-gray-100 px-3 py-1 rounded">H.264 (libx264, ultrafast)</span>
          </div>
        </div>
      </div>

      {/* System Information */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
            <Server className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <h3 className="text-gray-900">System Status</h3>
            <p className="text-gray-500 text-sm">Backend services and dependencies</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <p className="text-gray-900 font-medium">FFmpeg</p>
              <p className="text-gray-500 text-sm">Video processing engine</p>
            </div>
            <span className="text-sm bg-green-100 text-green-700 px-3 py-1 rounded">Installed</span>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <p className="text-gray-900 font-medium">Database</p>
              <p className="text-gray-500 text-sm">PostgreSQL (Replit)</p>
            </div>
            <span className="text-sm bg-green-100 text-green-700 px-3 py-1 rounded">Connected</span>
          </div>

          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <div>
              <p className="text-gray-900 font-medium">Camera Health Monitoring</p>
              <p className="text-gray-500 text-sm">Background health checks</p>
            </div>
            <span className="text-sm bg-green-100 text-green-700 px-3 py-1 rounded">Active (30s interval)</span>
          </div>
        </div>
      </div>

      {/* Info Note */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
        <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-blue-900 font-medium">System Configuration</p>
          <p className="text-blue-700 text-sm mt-1">
            These settings are configured in the backend services. To modify streaming or recording parameters, 
            update the FFmpeg service configuration files in <code className="bg-blue-100 px-1 rounded">backend/services/</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
