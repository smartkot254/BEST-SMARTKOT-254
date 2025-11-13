import { useEffect, useState } from 'react';
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { Dashboard } from './components/Dashboard';
import { CameraConfig } from './components/CameraConfig';
import { Recordings } from './components/Recordings';
import { Settings } from './components/Settings';
import { Users } from './pages/Users';
import { Clubs } from './pages/Clubs';
import { Courts } from './pages/Courts';
import { ActivityLogs } from './pages/ActivityLogs';
import { ClubDashboard } from './pages/ClubDashboard';
import { PlayersDashboard } from './pages/PlayersDashboard';
import { Video, Settings as SettingsIcon, Database, LayoutDashboard, LogOut, Users as UsersIcon, Building2, Trophy, Activity } from 'lucide-react';
import { Toaster } from 'sonner';
import { useStore } from './lib/store';
import { api } from './lib/api';
import { toast } from 'sonner';
import { detectSubdomain, getSubdomainConfig, type SubdomainType } from './lib/subdomain';

interface AppProps {
  onLogout: () => void;
}

export default function App({ onLogout }: AppProps) {
  const location = useLocation();
  const loadCameras = useStore((state) => state.loadCameras);
  const loadRecordings = useStore((state) => state.loadRecordings);
  const [userEmail, setUserEmail] = useState('');
  const [subdomain, setSubdomain] = useState<SubdomainType>('admin');

  useEffect(() => {
    const detectedSubdomain = detectSubdomain();
    setSubdomain(detectedSubdomain);
    
    loadCameras();
    loadRecordings();
    const email = localStorage.getItem('user_email') || '';
    const userRole = localStorage.getItem('user_role') || '';
    setUserEmail(email);

    // Enforce role-to-subdomain matching
    const config = getSubdomainConfig(detectedSubdomain);
    if (config.allowedRoles.length > 0 && userRole && !config.allowedRoles.includes(userRole)) {
      // User is on wrong subdomain for their role
      let correctSubdomain = 'admin';
      if (userRole === 'club_admin' || userRole === 'coach' || userRole === 'viewer') {
        correctSubdomain = 'club';
      } else if (userRole === 'player') {
        correctSubdomain = 'players';
      }
      
      // In production, redirect to correct subdomain
      const hostname = window.location.hostname;
      if (!hostname.includes('localhost') && !hostname.includes('127.0.0.1') && !hostname.includes('.replit.dev')) {
        const correctHost = correctSubdomain === 'admin' 
          ? 'smartkot.irishmedia.co.ke' 
          : `${correctSubdomain}.irishmedia.co.ke`;
        
        if (hostname !== correctHost) {
          toast.error('Redirecting to correct interface for your role...');
          window.location.href = `https://${correctHost}`;
          return;
        }
      }
    }
  }, [loadCameras, loadRecordings]);

  const config = getSubdomainConfig(subdomain);

  const handleLogout = async () => {
    try {
      await api.logout();
      // Clear all auth-related items from localStorage
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user_email');
      localStorage.removeItem('user_role');
      toast.success('Logged out successfully');
      onLogout();
    } catch (error) {
      console.error('Logout error:', error);
      // Clear localStorage even if API call fails
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user_email');
      localStorage.removeItem('user_role');
      toast.error('Logout failed');
      onLogout();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" richColors />
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                <Video className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-gray-900">{config.title}</h1>
                <p className="text-gray-500 text-sm">{config.description}</p>
              </div>
            </div>
            {subdomain !== 'players' && (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-sm text-gray-500">Logged in as</div>
                  <div className="text-sm font-medium text-gray-900">{userEmail}</div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-73px)]">
        <aside className="w-64 bg-white border-r border-gray-200">
          <nav className="p-4 space-y-1">
            {subdomain === 'admin' && (
              <>
                <Link
                  to="/"
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    location.pathname === '/'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <LayoutDashboard className="w-5 h-5" />
                  <span>Dashboard</span>
                </Link>
                <Link
                  to="/cameras"
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    location.pathname === '/cameras'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Video className="w-5 h-5" />
                  <span>Cameras</span>
                </Link>
                <Link
                  to="/recordings"
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    location.pathname === '/recordings'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Database className="w-5 h-5" />
                  <span>Recordings</span>
                </Link>
                <div className="mt-6 mb-2 px-4">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Administration</p>
                </div>
                <Link
                  to="/users"
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    location.pathname === '/users'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <UsersIcon className="w-5 h-5" />
                  <span>Users</span>
                </Link>
                <Link
                  to="/clubs"
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    location.pathname === '/clubs'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Building2 className="w-5 h-5" />
                  <span>Clubs</span>
                </Link>
                <Link
                  to="/courts"
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    location.pathname === '/courts'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Trophy className="w-5 h-5" />
                  <span>Courts</span>
                </Link>
                <Link
                  to="/activity-logs"
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    location.pathname === '/activity-logs'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Activity className="w-5 h-5" />
                  <span>Activity Logs</span>
                </Link>
                <div className="mt-6 mb-2 px-4">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">System</p>
                </div>
                <Link
                  to="/settings"
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    location.pathname === '/settings'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <SettingsIcon className="w-5 h-5" />
                  <span>System Info</span>
                </Link>
              </>
            )}

            {subdomain === 'club' && (
              <>
                <Link
                  to="/club-dashboard"
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    location.pathname === '/club-dashboard'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Trophy className="w-5 h-5" />
                  <span>Dashboard</span>
                </Link>
              </>
            )}

            {subdomain === 'players' && (
              <>
                <Link
                  to="/players-dashboard"
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    location.pathname === '/players-dashboard'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Trophy className="w-5 h-5" />
                  <span>My Activity</span>
                </Link>
              </>
            )}
          </nav>
        </aside>

        <main className="flex-1 overflow-auto">
          <Routes>
            {subdomain === 'admin' && (
              <>
                <Route path="/" element={<Dashboard />} />
                <Route path="/cameras" element={<CameraConfig />} />
                <Route path="/recordings" element={<Recordings />} />
                <Route path="/users" element={<Users />} />
                <Route path="/clubs" element={<Clubs />} />
                <Route path="/courts" element={<Courts />} />
                <Route path="/activity-logs" element={<ActivityLogs />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </>
            )}

            {subdomain === 'club' && (
              <>
                <Route path="/" element={<Navigate to="/club-dashboard" replace />} />
                <Route path="/club-dashboard" element={<ClubDashboard />} />
                <Route path="*" element={<Navigate to="/club-dashboard" replace />} />
              </>
            )}

            {subdomain === 'players' && (
              <>
                <Route path="/" element={<Navigate to="/players-dashboard" replace />} />
                <Route path="/players-dashboard" element={<PlayersDashboard />} />
                <Route path="*" element={<Navigate to="/players-dashboard" replace />} />
              </>
            )}
          </Routes>
        </main>
      </div>
    </div>
  );
}
