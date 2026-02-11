import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppStore } from '../stores/appStore';
import { useSearchStore } from '../stores/searchStore';
import { initCollections, getDashboardStats, getActivityLog } from '../services/database';

export default function Dashboard() {
  const user = useAppStore(s => s.user);
  const searchCount = useSearchStore(s => s.searchCount);
  const [stats, setStats] = useState({ searches: 0, resumes: 0 });
  const [activity, setActivity] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      initCollections();
      const [s, a] = await Promise.all([getDashboardStats(), getActivityLog(20)]);
      setStats(s);
      setActivity(a);
    })();
  }, []);

  const greeting = user ? `Welcome back, ${user.firstName || user.name}` : 'Welcome to Talent Sourcing Hub';

  return (
    <div className="space-y-8">
      {/* ── Hero: AI Sourcer CTA ── */}
      <div
        onClick={() => navigate('/sourcer')}
        className="relative overflow-hidden bg-gradient-to-br from-violet-600 via-indigo-600 to-purple-700 rounded-2xl p-8 md:p-10 text-white cursor-pointer group transition-shadow hover:shadow-2xl hover:shadow-violet-500/25"
      >
        {/* Decorative grid */}
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        {/* Glow orb */}
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-white/10 rounded-full blur-3xl group-hover:bg-white/15 transition-colors" />

        <div className="relative flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center text-3xl shrink-0 group-hover:scale-110 transition-transform">
            🤖
          </div>
          <div className="flex-1">
            <p className="text-violet-200 text-sm font-medium mb-1">{greeting}</p>
            <h2 className="text-2xl md:text-3xl font-bold mb-2">AI Sourcer</h2>
            <p className="text-violet-100 max-w-xl">Describe any role, attach context, and get 20 qualified candidates ranked by fit — powered by AI that analyzes requirements, searches across all sources, and matches talent at scale.</p>
          </div>
          <div className="shrink-0">
            <span className="inline-flex items-center gap-2 px-6 py-3 bg-white text-violet-700 font-bold rounded-xl group-hover:bg-violet-50 transition-colors shadow-lg">
              Start Sourcing
              <svg className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>
            </span>
          </div>
        </div>

        {/* Pipeline steps preview */}
        <div className="relative mt-8 flex items-center gap-2 overflow-x-auto pb-1">
          {['Describe Role', 'Add Context', 'AI Analyzes', 'Search Sources', 'Match & Rank', '20 Candidates'].map((step, i) => (
            <div key={i} className="flex items-center">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 backdrop-blur rounded-full text-xs font-medium text-violet-100 whitespace-nowrap">
                <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold">{i + 1}</span>
                {step}
              </div>
              {i < 5 && <div className="w-3 h-px bg-white/30 mx-0.5 shrink-0" />}
            </div>
          ))}
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Candidates Sourced" value="—" icon={<CandidatesIcon />} accent="violet" />
        <StatCard label="Searches Generated" value={searchCount} icon={<SearchesIcon />} accent="blue" />
        <StatCard label="Saved Searches" value={stats.searches} icon={<SavedIcon />} accent="emerald" />
        <StatCard label="Resumes Analyzed" value={stats.resumes} icon={<ResumesIcon />} accent="amber" />
      </div>

      {/* ── Tools Grid ── */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Tools</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <ToolCard to="/search" icon="🔍" title="Search Builder" desc="Boolean search queries for any platform" />
          <ToolCard to="/resumes" icon="📄" title="Resume Intel" desc="AI-powered resume analysis & matching" />
          <ToolCard to="/warroom" icon="🎯" title="War Room" desc="Real-time team collaboration" />
          <ToolCard to="/analytics" icon="📊" title="Analytics" desc="Sourcing metrics & insights" />
        </div>
      </div>

      {/* ── Activity Feed ── */}
      {activity.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800">
            {activity.slice(0, 8).map((a, i) => (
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

// ── Stat Card ──
function StatCard({ label, value, icon, accent }) {
  const ring = {
    violet: 'bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400',
    blue: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400',
    emerald: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    amber: 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400',
  }[accent] || '';

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${ring}`}>{icon}</div>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm text-gray-500 dark:text-gray-400">{label}</div>
    </div>
  );
}

// ── Tool Card ──
function ToolCard({ to, icon, title, desc }) {
  return (
    <Link to={to} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 hover:shadow-md hover:border-primary-300 dark:hover:border-primary-700 transition-all group">
      <span className="text-2xl">{icon}</span>
      <h4 className="font-semibold mt-2 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">{title}</h4>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{desc}</p>
    </Link>
  );
}

// ── Stat Icons (small inline SVGs) ──
function CandidatesIcon() {
  return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg>;
}
function SearchesIcon() {
  return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>;
}
function SavedIcon() {
  return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" /></svg>;
}
function ResumesIcon() {
  return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>;
}

// ── Helpers ──
function actionIcon(action) {
  const map = { app_open: '🚀', save_search: '💾', delete_search: '🗑️', generate_search: '🔍', ai_sourcing: '🤖', ai_sourcing_more: '🤖' };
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
