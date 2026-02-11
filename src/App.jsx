import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAppStore } from './stores/appStore';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import Toast from './components/common/Toast';
import Dashboard from './pages/Dashboard';
import SearchBuilder from './pages/SearchBuilder';
import Pipeline from './pages/Pipeline';
import ResumeIntel from './pages/ResumeIntel';
import WarRoom from './pages/WarRoom';
import Analytics from './pages/Analytics';

export default function App() {
  const darkMode = useAppStore(s => s.darkMode);
  const initUser = useAppStore(s => s.initUser);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => { initUser(); }, [initUser]);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-[1400px] mx-auto p-6">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/search" element={<SearchBuilder />} />
              <Route path="/pipeline" element={<Pipeline />} />
              <Route path="/pipeline/:id" element={<Pipeline />} />
              <Route path="/resumes" element={<ResumeIntel />} />
              <Route path="/warroom" element={<WarRoom />} />
              <Route path="/warroom/:id" element={<WarRoom />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
      <Toast />
    </div>
  );
}
