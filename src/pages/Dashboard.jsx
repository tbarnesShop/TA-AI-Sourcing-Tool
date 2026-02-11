import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../stores/appStore';
import { useSearchStore } from '../stores/searchStore';
import { usePipelineStore } from '../stores/pipelineStore';
import { initCollections, getDashboardStats, getActivityLog, getSavedSearches } from '../services/database';

export default function Dashboard() {
  const user = useAppStore(s => s.user);
  const searchCount = useSearchStore(s => s.searchCount);
  const [stats, setStats] = useState({ searches: 0, candidates: 0, pipelines: 0, resumes: 0 });
  const [activity, setActivity] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      initCollections();
      const [s, a] = await Promise.all([getDashboardStats(), getActivityLog(20)]);
      setStats(s);
      setActivity(a);
      setLoaded(true);
    })();
  }, []);

  const greeting = user ? `Welcome back, ${user.firstName || user.name}` : 'Welcome to Talent Scout';

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="bg-gradient-to-br from-primary-700 to-primary-500 rounded-2xl p-8 text-white">
        <h2 className="text-2xl font-bold mb-1">{greeting}</h2>
        <p className="text-primary-100">Your AI-powered recruiting war room.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Searches Generated" value={searchCount} icon="🔍" to="/search" />
        <StatCard label="Saved Searches" value={stats.searches} icon="💾" to="/search" />
        <StatCard label="Candidates" value={stats.candidates} icon="👤" to="/pipeline" />
        <StatCard label="Pipelines" value={stats.pipelines} icon="📋" to="/pipeline" />
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <ActionCard to="/search" icon="🔍" title="Build a Search" desc="Create boolean search queries for any platform" />
          <ActionCard to="/pipeline" icon="📋" title="Manage Pipeline" desc="Track candidates through your hiring funnel" />
          <ActionCard to="/resumes" icon="📄" title="Upload Resumes" desc="AI-powered resume analysis and matching" />
          <ActionCard to="/warroom" icon="🎯" title="War Room" desc="Collaborate in real-time with your team" />
          <ActionCard to="/analytics" icon="📊" title="View Analytics" desc="Pipeline metrics and recruiting insights" />
        </div>
      </div>

      {/* Activity Feed */}
      {activity.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800">
            {activity.slice(0, 10).map((a, i) => (
              <div key={a.id || i} className="px-5 py-3 flex items-center gap-3 text-sm">
                <span className="text-lg">{actionIcon(a.action)}</span>
                <span className="flex-1">{a.description}</span>
                <span className="text-xs text-gray-400">{timeAgo(a.created_at || a.timestamp)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, icon, to }) {
  return (
    <Link to={to} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 hover:shadow-md transition-shadow">
      <div className="text-2xl mb-2">{icon}</div>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm text-gray-500 dark:text-gray-400">{label}</div>
    </Link>
  );
}

function ActionCard({ to, icon, title, desc }) {
  return (
    <Link to={to} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 hover:shadow-md hover:border-primary-300 dark:hover:border-primary-700 transition-all group">
      <span className="text-2xl">{icon}</span>
      <h4 className="font-semibold mt-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">{title}</h4>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{desc}</p>
    </Link>
  );
}

function actionIcon(action) {
  const map = { app_open: '🚀', save_search: '💾', delete_search: '🗑️', generate_search: '🔍', save_candidate: '👤', create_pipeline: '📋' };
  return map[action] || '📌';
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const s = Math.floor((Date.now() - d) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
