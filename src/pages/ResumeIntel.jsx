import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '../stores/appStore';
import { initCollections, getResumes, createResume, deleteResume as dbDeleteResume } from '../services/database';
import { uploadFile, extractPdfText } from '../services/files';
import { analyzeProfile } from '../services/ai';

export default function ResumeIntel() {
  const showToast = useAppStore(s => s.showToast);
  const user = useAppStore(s => s.user);
  const [resumes, setResumes] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [filter, setFilter] = useState('');

  const load = async () => { initCollections(); setResumes(await getResumes()); };
  useEffect(() => { load(); }, []);

  const processFile = useCallback(async (file) => {
    if (!file || file.type !== 'application/pdf') { showToast('Only PDF files supported', 'error'); return; }
    setUploading(true);
    try {
      // Extract text
      const text = await extractPdfText(file);
      if (!text || text.length < 20) { showToast('Could not extract text from PDF', 'error'); setUploading(false); return; }

      // Upload file
      let fileInfo = null;
      try {
        const result = await uploadFile(file, (p) => {});
        fileInfo = result.files[0];
      } catch (e) { console.warn('Upload failed (non-fatal):', e); }

      // AI Analysis
      setAnalyzing(file.name);
      let analysis = null;
      try {
        const r = await analyzeProfile(text, '', () => {});
        const jt = r.match(/JOB_TITLE:\s*(.+?)(?=\n[A-Z_]+:|$)/s)?.[1]?.trim() || '';
        const kw = r.match(/INCLUDE_KEYWORDS:\s*(.+?)(?=\n[A-Z_]+:|$)/s)?.[1]?.trim() || '';
        const fb = r.match(/FEEDBACK:\s*(.+?)(?=\n[A-Z_]+:|$)/s)?.[1]?.trim() || '';
        analysis = { jobTitle: jt, keywords: kw, feedback: fb };
      } catch (e) { console.warn('Analysis failed:', e); }

      // Store in DB
      await createResume({
        fileName: file.name,
        fileUrl: fileInfo?.fullUrl || fileInfo?.url || null,
        fileSize: file.size,
        text: text.slice(0, 2000),
        analysis,
        uploadedBy: user?.name || 'anonymous',
      });

      await load();
      showToast('Resume processed!');
    } catch (e) {
      showToast(e.message, 'error');
    }
    setUploading(false);
    setAnalyzing(null);
  }, [user, showToast]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    files.forEach(processFile);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this resume?')) return;
    await dbDeleteResume(id);
    await load();
    showToast('Deleted');
  };

  const filtered = filter
    ? resumes.filter(r => {
        const s = `${r.fileName} ${r.analysis?.jobTitle || ''} ${r.analysis?.keywords || ''}`.toLowerCase();
        return s.includes(filter.toLowerCase());
      })
    : resumes;

  return (
    <div className="space-y-6">
      {/* Upload Zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-2xl p-12 text-center transition-all ${dragOver ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/10' : 'border-gray-300 dark:border-gray-700 hover:border-primary-400'}`}
      >
        <div className="text-4xl mb-4">📄</div>
        <p className="text-lg font-semibold mb-1">{uploading ? `Processing ${analyzing || '...'}` : 'Drop PDF resumes here'}</p>
        <p className="text-sm text-gray-500 mb-4">AI will extract text, analyze skills, and match to roles</p>
        {!uploading && (
          <label className="inline-flex px-6 py-2.5 bg-primary-500 text-white rounded-xl font-medium hover:bg-primary-600 cursor-pointer transition-colors">
            Browse Files
            <input type="file" accept=".pdf" multiple onChange={e => Array.from(e.target.files).forEach(processFile)} className="hidden" />
          </label>
        )}
        {uploading && <div className="inline-flex items-center gap-2 text-primary-500"><div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" /> Processing...</div>}
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search resumes by name, title, or skills..." className="flex-1 px-4 py-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-sm" />
        <span className="text-sm text-gray-500">{filtered.length} resume{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Resume Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(r => (
          <div key={r.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 hover:shadow-md transition-shadow group">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="font-semibold text-sm">{r.analysis?.jobTitle || r.fileName}</h4>
                <p className="text-xs text-gray-500">{r.fileName}</p>
              </div>
              <button onClick={() => handleDelete(r.id)} className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-opacity text-xs">✕</button>
            </div>
            {r.analysis?.keywords && (
              <div className="flex flex-wrap gap-1 mb-3">
                {r.analysis.keywords.split(',').slice(0, 5).map((k, i) => (
                  <span key={i} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded text-xs">{k.trim()}</span>
                ))}
              </div>
            )}
            {r.analysis?.feedback && <p className="text-xs text-gray-500 line-clamp-2">{r.analysis.feedback}</p>}
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
              <span className="text-xs text-gray-400">{r.uploadedBy} &middot; {new Date(r.created_at).toLocaleDateString()}</span>
              {r.fileUrl && <a href={r.fileUrl} target="_blank" rel="noopener" className="text-xs text-primary-500 hover:underline">View PDF ↗</a>}
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && !uploading && (
        <div className="text-center py-12 text-gray-400">
          <p className="text-lg">No resumes yet</p>
          <p className="text-sm">Upload PDF resumes to build your talent database.</p>
        </div>
      )}
    </div>
  );
}
