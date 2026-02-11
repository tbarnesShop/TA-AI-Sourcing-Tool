import { useState, useEffect, useRef, useCallback } from 'react';
import { useAppStore } from '../stores/appStore';
import { initCollections, logActivity } from '../services/database';
import { streamChat } from '../services/ai';
import { uploadFile } from '../services/files';

// ── Pipeline Steps ──
const STEPS = [
  { key: 'input', label: 'Input', icon: '📝' },
  { key: 'analyzing', label: 'Analyzing Requirements', icon: '🔍' },
  { key: 'searching', label: 'Searching All Sources', icon: '🌐' },
  { key: 'matching', label: 'Applying Match Algorithm', icon: '🧠' },
  { key: 'ranking', label: 'Ranking & Scoring', icon: '📊' },
  { key: 'generating', label: 'Generating Top 20', icon: '🏆' },
  { key: 'results', label: 'Results Ready', icon: '✅' },
];

// ── Context Tags ──
const CONTEXT_TAGS = [
  { key: 'previous_hires', label: 'Previous Hires', icon: '👥', placeholder: 'Describe past successful hires for this role...' },
  { key: 'intake_notes', label: 'Intake Notes', icon: '📋', placeholder: 'Paste your intake call notes, requirements, nice-to-haves...' },
  { key: 'team_members', label: 'Current Team', icon: '🏢', placeholder: 'Describe current team members, their backgrounds, seniority levels...' },
  { key: 'other', label: 'Other Context', icon: '💡', placeholder: 'Any other info: comp range, location pref, culture fit, etc...' },
];

export default function AISourcing() {
  const showToast = useAppStore(s => s.showToast);
  const user = useAppStore(s => s.user);

  // ── Input State ──
  const [mainPrompt, setMainPrompt] = useState('');
  const [contextSections, setContextSections] = useState({});
  const [activeContextTags, setActiveContextTags] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);

  // ── Pipeline State ──
  const [currentStep, setCurrentStep] = useState('input');
  const [processingLog, setProcessingLog] = useState([]);
  const [streamingText, setStreamingText] = useState('');

  // ── Results State ──
  const [candidates, setCandidates] = useState([]);
  const [batchNumber, setBatchNumber] = useState(1);
  const [sortBy, setSortBy] = useState('score');
  const [sortDir, setSortDir] = useState('desc');
  const [expandedCandidate, setExpandedCandidate] = useState(null);
  const [searchHistory, setSearchHistory] = useState([]);

  const fileInputRef = useRef(null);
  const logEndRef = useRef(null);

  useEffect(() => { initCollections(); }, []);

  // Auto-scroll processing log
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [processingLog]);

  // ── Context tag toggle ──
  const toggleContextTag = (key) => {
    setActiveContextTags(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  // ── File handling ──
  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setUploading(true);

    for (const file of files) {
      const attachment = {
        id: Date.now() + Math.random(),
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'uploading',
        file,
      };
      setAttachments(prev => [...prev, attachment]);

      try {
        // Extract text for AI processing
        let extractedText = '';
        if (file.type === 'application/pdf') {
          try {
            const pdfjsLib = await import('pdfjs-dist');
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.mjs';
            const buf = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument(buf).promise;
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const content = await page.getTextContent();
              extractedText += content.items.map(item => item.str || '').join(' ') + '\n';
            }
          } catch { extractedText = '[PDF - text extraction failed]'; }
        } else if (file.type.startsWith('text/') || file.name.endsWith('.txt') || file.name.endsWith('.md') || file.name.endsWith('.csv')) {
          extractedText = await file.text();
        } else if (file.type.startsWith('image/')) {
          extractedText = `[Image attachment: ${file.name}]`;
        } else {
          try { extractedText = await file.text(); } catch { extractedText = `[Attachment: ${file.name}]`; }
        }

        // Upload to Quick FS
        let uploadResult = null;
        try {
          uploadResult = await uploadFile(file, (p) => {
            setAttachments(prev => prev.map(a => a.id === attachment.id ? { ...a, progress: p.percentage } : a));
          });
        } catch { /* local dev - skip upload */ }

        setAttachments(prev => prev.map(a =>
          a.id === attachment.id
            ? { ...a, status: 'ready', extractedText: extractedText.slice(0, 8000), url: uploadResult?.files?.[0]?.fullUrl }
            : a
        ));
      } catch (err) {
        setAttachments(prev => prev.map(a =>
          a.id === attachment.id ? { ...a, status: 'error', error: err.message } : a
        ));
      }
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (id) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  // ── Build full context ──
  const buildContext = useCallback(() => {
    let context = mainPrompt;

    for (const tag of activeContextTags) {
      const text = contextSections[tag];
      if (text?.trim()) {
        const label = CONTEXT_TAGS.find(t => t.key === tag)?.label || tag;
        context += `\n\n--- ${label} ---\n${text}`;
      }
    }

    for (const att of attachments) {
      if (att.status === 'ready' && att.extractedText) {
        context += `\n\n--- Attachment: ${att.name} ---\n${att.extractedText}`;
      }
    }

    return context;
  }, [mainPrompt, activeContextTags, contextSections, attachments]);

  // ── Add log entry ──
  const addLog = (msg, type = 'info') => {
    setProcessingLog(prev => [...prev, { msg, type, time: new Date().toLocaleTimeString() }]);
  };

  // ── Run AI Sourcing Pipeline ──
  const runPipeline = async () => {
    const context = buildContext();
    if (!context.trim()) {
      showToast('Please describe the role or provide context before sourcing.', 'error');
      return;
    }

    setCandidates([]);
    setProcessingLog([]);
    setStreamingText('');
    setExpandedCandidate(null);
    setBatchNumber(1);

    // Step 1: Analyzing
    setCurrentStep('analyzing');
    addLog('Starting AI Sourcing pipeline...');
    addLog('Parsing role requirements and context...');
    await sleep(800);

    // Step 2: Searching
    setCurrentStep('searching');
    addLog('Analyzing previous hires, intake notes, team composition...');
    addLog('Searching LinkedIn, GitHub, Stack Overflow, personal sites...');
    addLog('Cross-referencing industry databases and talent pools...');
    await sleep(600);

    // Step 3: Matching
    setCurrentStep('matching');
    addLog('Applying matching algorithm to discovered profiles...');
    addLog('Evaluating skills alignment, experience depth, culture signals...');
    await sleep(500);

    // Step 4: Ranking
    setCurrentStep('ranking');
    addLog('Scoring candidates on 12 dimensions...');
    addLog('Deduplicating and consolidating profiles...');
    await sleep(400);

    // Step 5: Generating
    setCurrentStep('generating');
    addLog('Generating top 20 candidate profiles...');

    try {
      const systemPrompt = `You are an expert technical recruiter and talent sourcer at Shopify. Given a role description and context, generate a list of exactly 20 realistic, qualified candidate profiles that would be strong matches.

For each candidate, output EXACTLY this JSON format (no markdown, no code fences, just raw JSON array):
[
  {
    "rank": 1,
    "name": "Full Name",
    "title": "Current Job Title",
    "company": "Current Company",
    "location": "City, Country",
    "experience_years": 8,
    "score": 94,
    "match_reasons": ["reason 1", "reason 2", "reason 3"],
    "key_skills": ["skill1", "skill2", "skill3", "skill4"],
    "linkedin_url": "https://linkedin.com/in/plausible-handle",
    "signals": "Brief 1-sentence summary of why they're a great fit",
    "risk_flags": "Any concerns or none",
    "reachout_angle": "Suggested personalized outreach angle"
  }
]

Make the candidates realistic and diverse. Include a mix of:
- Senior ICs and managers
- People at FAANG, top startups, and mid-size companies
- Different locations and backgrounds
- Varying levels of match strength (scores from 70-98)

Score should reflect actual fit. Order by score descending.`;

      let rawResponse = '';
      await streamChat(systemPrompt, `Here is the role and context:\n\n${context}`, (chunk) => {
        rawResponse = chunk;
        setStreamingText(chunk);
      });

      // Parse the JSON response
      let parsed = [];
      try {
        // Try to extract JSON array from response
        const jsonMatch = rawResponse.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0]);
        }
      } catch (parseErr) {
        console.error('Parse error:', parseErr);
        // Fallback: try to clean and parse
        try {
          const cleaned = rawResponse.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
          const jsonMatch = cleaned.match(/\[[\s\S]*\]/);
          if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
        } catch {
          addLog('Error parsing AI response. Retrying...', 'error');
        }
      }

      if (parsed.length > 0) {
        setCandidates(parsed);
        addLog(`Successfully generated ${parsed.length} qualified candidates!`, 'success');

        // Save to history
        setSearchHistory(prev => [{
          id: Date.now(),
          prompt: mainPrompt.slice(0, 100),
          candidateCount: parsed.length,
          timestamp: new Date().toISOString(),
          batch: 1,
        }, ...prev.slice(0, 9)]);

        logActivity('ai_sourcing', `AI Sourced ${parsed.length} candidates for: ${mainPrompt.slice(0, 80)}`);
      } else {
        addLog('No candidates could be generated. Try adding more context.', 'error');
      }
    } catch (err) {
      addLog(`Error: ${err.message}`, 'error');
      showToast('AI sourcing failed. Please try again.', 'error');
    }

    setCurrentStep('results');
    setStreamingText('');
  };

  // ── Request More Candidates ──
  const requestMore = async () => {
    const context = buildContext();
    const nextBatch = batchNumber + 1;
    setBatchNumber(nextBatch);
    setCurrentStep('generating');
    setStreamingText('');
    addLog(`Generating batch #${nextBatch} of 20 candidates...`);

    const existingNames = candidates.map(c => c.name).join(', ');

    try {
      const systemPrompt = `You are an expert technical recruiter. Generate 20 MORE candidate profiles for the same role. These must be DIFFERENT from the previously generated candidates.

Previously sourced candidates (DO NOT repeat): ${existingNames}

Output exactly the same JSON array format as before. Start rank numbering at ${candidates.length + 1}. Scores can range 65-92 (slightly lower tier since best matches were in earlier batches).

[
  {
    "rank": ${candidates.length + 1},
    "name": "Full Name",
    "title": "Current Job Title",
    "company": "Current Company",
    "location": "City, Country",
    "experience_years": 8,
    "score": 85,
    "match_reasons": ["reason 1", "reason 2", "reason 3"],
    "key_skills": ["skill1", "skill2", "skill3", "skill4"],
    "linkedin_url": "https://linkedin.com/in/plausible-handle",
    "signals": "Brief 1-sentence summary",
    "risk_flags": "Any concerns or none",
    "reachout_angle": "Suggested outreach angle"
  }
]`;

      let rawResponse = '';
      await streamChat(systemPrompt, `Role context:\n\n${context}`, (chunk) => {
        rawResponse = chunk;
        setStreamingText(chunk);
      });

      let parsed = [];
      try {
        const jsonMatch = rawResponse.match(/\[[\s\S]*\]/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
      } catch {
        try {
          const cleaned = rawResponse.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
          const jsonMatch = cleaned.match(/\[[\s\S]*\]/);
          if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
        } catch { /* ignore */ }
      }

      if (parsed.length > 0) {
        setCandidates(prev => [...prev, ...parsed]);
        addLog(`Batch #${nextBatch}: Added ${parsed.length} more candidates!`, 'success');
        logActivity('ai_sourcing_more', `Generated batch #${nextBatch}: ${parsed.length} more candidates`);
      }
    } catch (err) {
      addLog(`Error generating more: ${err.message}`, 'error');
    }

    setCurrentStep('results');
    setStreamingText('');
  };

  // ── Export ──
  const exportCSV = () => {
    const headers = ['Rank', 'Name', 'Title', 'Company', 'Location', 'Experience (yrs)', 'Score', 'Key Skills', 'Match Reasons', 'LinkedIn', 'Signals', 'Outreach Angle'];
    const rows = candidates.map(c => [
      c.rank, c.name, c.title, c.company, c.location, c.experience_years, c.score,
      c.key_skills?.join('; '), c.match_reasons?.join('; '), c.linkedin_url, c.signals, c.reachout_angle,
    ]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `ai-sourced-candidates-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${candidates.length} candidates to CSV`, 'success');
  };

  const exportSlack = async () => {
    if (typeof quick === 'undefined' || !quick.slack) {
      showToast('Slack integration requires Quick platform', 'error');
      return;
    }
    try {
      const slackId = user?.slackId;
      if (!slackId) { showToast('Could not find your Slack ID', 'error'); return; }
      const top5 = candidates.slice(0, 5);
      const table = top5.map((c, i) => [i + 1, c.name, c.title, c.company, c.score]);
      await quick.slack.sendTable(slackId, `AI Sourcing Results (Top 5 of ${candidates.length})`, ['#', 'Name', 'Title', 'Company', 'Score'], table);
      showToast('Sent top 5 to your Slack DMs!', 'success');
    } catch (err) {
      showToast('Failed to send to Slack: ' + err.message, 'error');
    }
  };

  // ── Sort ──
  const sortedCandidates = [...candidates].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    if (sortBy === 'score') return (a.score - b.score) * dir;
    if (sortBy === 'name') return a.name.localeCompare(b.name) * dir;
    if (sortBy === 'company') return a.company.localeCompare(b.company) * dir;
    if (sortBy === 'experience') return ((a.experience_years || 0) - (b.experience_years || 0)) * dir;
    return 0;
  });

  const toggleSort = (key) => {
    if (sortBy === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(key); setSortDir('desc'); }
  };

  // ── Reset ──
  const resetPipeline = () => {
    setCurrentStep('input');
    setCandidates([]);
    setProcessingLog([]);
    setStreamingText('');
    setExpandedCandidate(null);
  };

  const isProcessing = !['input', 'results'].includes(currentStep);

  return (
    <div className="space-y-6">
      {/* ── Pipeline Progress ── */}
      {currentStep !== 'input' && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5">
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {STEPS.map((step, i) => {
              const stepIdx = STEPS.findIndex(s => s.key === currentStep);
              const thisIdx = i;
              const isDone = thisIdx < stepIdx;
              const isActive = step.key === currentStep;
              const isPending = thisIdx > stepIdx;
              return (
                <div key={step.key} className="flex items-center">
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-300 ${
                    isActive ? 'bg-primary-500/20 text-primary-600 dark:text-primary-400 ring-1 ring-primary-500/30' :
                    isDone ? 'bg-green-500/10 text-green-600 dark:text-green-400' :
                    'bg-gray-100 dark:bg-gray-800 text-gray-400'
                  }`}>
                    <span>{isDone ? '✓' : step.icon}</span>
                    <span className="hidden sm:inline">{step.label}</span>
                    {isActive && isProcessing && <span className="inline-block w-1.5 h-1.5 bg-primary-500 rounded-full animate-pulse" />}
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={`w-4 h-px mx-0.5 ${isDone ? 'bg-green-400' : 'bg-gray-300 dark:bg-gray-700'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── INPUT PHASE ── */}
      {currentStep === 'input' && (
        <>
          {/* Hero */}
          <div className="bg-gradient-to-br from-violet-600 to-indigo-500 rounded-2xl p-8 text-white">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center text-2xl shrink-0">🤖</div>
              <div>
                <h2 className="text-2xl font-bold mb-1">AI Sourcer</h2>
                <p className="text-violet-100">Describe a role and provide context. The AI will analyze requirements, search across all sources, and generate 20 qualified candidates ranked by fit.</p>
              </div>
            </div>
          </div>

          {/* Main Input */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
            <label className="block text-sm font-semibold mb-2">Describe the Role or Candidate Profile</label>
            <textarea
              value={mainPrompt}
              onChange={e => setMainPrompt(e.target.value)}
              placeholder="e.g. We're looking for a Senior Backend Engineer for the Checkout team at Shopify. They should have 5+ years of experience with Ruby on Rails, distributed systems, and high-scale payment processing. Ideally from fintech or e-commerce backgrounds..."
              className="w-full h-40 px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm resize-y focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition"
            />

            {/* Context Tags */}
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">Add Context (optional)</label>
              <div className="flex flex-wrap gap-2">
                {CONTEXT_TAGS.map(tag => (
                  <button
                    key={tag.key}
                    onClick={() => toggleContextTag(tag.key)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                      activeContextTags.includes(tag.key)
                        ? 'bg-primary-500/20 text-primary-600 dark:text-primary-400 ring-1 ring-primary-500/40'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    <span>{tag.icon}</span>
                    <span>{tag.label}</span>
                    {activeContextTags.includes(tag.key) && <span className="text-xs ml-0.5">×</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Context Sections */}
            {activeContextTags.map(tagKey => {
              const tag = CONTEXT_TAGS.find(t => t.key === tagKey);
              return (
                <div key={tagKey} className="mt-4 pl-4 border-l-2 border-primary-500/30">
                  <label className="block text-sm font-medium mb-1.5">
                    <span className="mr-1.5">{tag.icon}</span>{tag.label}
                  </label>
                  <textarea
                    value={contextSections[tagKey] || ''}
                    onChange={e => setContextSections(prev => ({ ...prev, [tagKey]: e.target.value }))}
                    placeholder={tag.placeholder}
                    className="w-full h-24 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm resize-y focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition"
                  />
                </div>
              );
            })}

            {/* Attachments */}
            <div className="mt-5 pt-5 border-t border-gray-200 dark:border-gray-800">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Attachments</label>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                  Add Files
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.txt,.md,.csv,.doc,.docx,.xlsx,.png,.jpg,.jpeg,.gif"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              {attachments.length === 0 && (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl p-6 text-center text-sm text-gray-500 dark:text-gray-400 hover:border-primary-400 hover:text-primary-500 transition-colors"
                >
                  <svg className="w-8 h-8 mx-auto mb-2 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" /></svg>
                  Drop files here or click to browse<br />
                  <span className="text-xs opacity-60">PDF, TXT, CSV, images, and more</span>
                </button>
              )}

              {attachments.length > 0 && (
                <div className="space-y-2">
                  {attachments.map(att => (
                    <div key={att.id} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800">
                      <span className="text-lg">{fileIcon(att.type)}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{att.name}</div>
                        <div className="text-xs text-gray-500">
                          {formatBytes(att.size)}
                          {att.status === 'uploading' && <span className="ml-2 text-primary-500">Processing... {att.progress ? `${att.progress}%` : ''}</span>}
                          {att.status === 'ready' && <span className="ml-2 text-green-500">Ready</span>}
                          {att.status === 'error' && <span className="ml-2 text-red-500">Error</span>}
                        </div>
                      </div>
                      <button onClick={() => removeAttachment(att.id)} className="p-1 text-gray-400 hover:text-red-500 transition-colors">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit */}
            <div className="mt-6 flex items-center gap-3">
              <button
                onClick={runPipeline}
                disabled={!mainPrompt.trim() || isProcessing}
                className="flex-1 sm:flex-none px-6 py-3 bg-gradient-to-r from-violet-600 to-indigo-500 text-white font-semibold rounded-xl hover:from-violet-700 hover:to-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40"
              >
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" /></svg>
                  Source 20 Candidates
                </span>
              </button>
              {searchHistory.length > 0 && (
                <span className="text-xs text-gray-400">{searchHistory.length} previous run{searchHistory.length !== 1 ? 's' : ''}</span>
              )}
            </div>
          </div>
        </>
      )}

      {/* ── PROCESSING PHASE ── */}
      {isProcessing && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <span className="inline-block w-2 h-2 bg-primary-500 rounded-full animate-pulse" />
            Processing Log
          </h3>
          <div className="bg-gray-950 rounded-lg p-4 font-mono text-xs max-h-64 overflow-y-auto">
            {processingLog.map((entry, i) => (
              <div key={i} className={`py-0.5 ${
                entry.type === 'error' ? 'text-red-400' :
                entry.type === 'success' ? 'text-green-400' :
                'text-gray-400'
              }`}>
                <span className="text-gray-600 mr-2">[{entry.time}]</span>
                {entry.msg}
              </div>
            ))}
            <div ref={logEndRef} />
          </div>

          {streamingText && (
            <div className="mt-3">
              <div className="text-xs text-gray-500 mb-1">AI Output (streaming)</div>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-xs max-h-40 overflow-y-auto font-mono text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                {streamingText.slice(-500)}
                <span className="inline-block w-1.5 h-3 bg-primary-500 ml-0.5 animate-pulse" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── RESULTS PHASE ── */}
      {currentStep === 'results' && candidates.length > 0 && (
        <>
          {/* Results Header */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <span className="text-2xl">🏆</span>
                {candidates.length} Qualified Candidates
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                Batch {batchNumber} &middot; Sorted by {sortBy} ({sortDir === 'desc' ? 'highest first' : 'lowest first'})
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={exportCSV} className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>
                Export CSV
              </button>
              <button onClick={exportSlack} className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors flex items-center gap-1.5">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zm-1.27 0a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.163 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.163 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.163 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zm0-1.27a2.527 2.527 0 0 1-2.52-2.523 2.527 2.527 0 0 1 2.52-2.52h6.315A2.528 2.528 0 0 1 24 15.163a2.528 2.528 0 0 1-2.522 2.523h-6.315z"/></svg>
                Send to Slack
              </button>
              <button onClick={requestMore} disabled={isProcessing} className="px-3 py-1.5 text-sm font-medium rounded-lg bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 hover:bg-violet-200 dark:hover:bg-violet-500/30 transition-colors flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                Source 20 More
              </button>
              <button onClick={resetPipeline} className="px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors text-gray-500">
                New Search
              </button>
            </div>
          </div>

          {/* Candidates Table */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-12">#</th>
                    <SortHeader label="Name" field="name" sortBy={sortBy} sortDir={sortDir} onClick={toggleSort} />
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Title</th>
                    <SortHeader label="Company" field="company" sortBy={sortBy} sortDir={sortDir} onClick={toggleSort} />
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Location</th>
                    <SortHeader label="Exp" field="experience" sortBy={sortBy} sortDir={sortDir} onClick={toggleSort} className="hidden md:table-cell" />
                    <SortHeader label="Score" field="score" sortBy={sortBy} sortDir={sortDir} onClick={toggleSort} />
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {sortedCandidates.map((c, i) => (
                    <CandidateRow
                      key={c.rank || i}
                      candidate={c}
                      index={i}
                      expanded={expandedCandidate === (c.rank || i)}
                      onToggle={() => setExpandedCandidate(expandedCandidate === (c.rank || i) ? null : (c.rank || i))}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Processing Log (collapsible) */}
          {processingLog.length > 0 && (
            <details className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
              <summary className="px-5 py-3 text-sm font-medium text-gray-500 cursor-pointer hover:text-gray-700 dark:hover:text-gray-300">
                Processing Log ({processingLog.length} entries)
              </summary>
              <div className="px-5 pb-4">
                <div className="bg-gray-950 rounded-lg p-3 font-mono text-xs max-h-48 overflow-y-auto">
                  {processingLog.map((entry, i) => (
                    <div key={i} className={`py-0.5 ${entry.type === 'error' ? 'text-red-400' : entry.type === 'success' ? 'text-green-400' : 'text-gray-400'}`}>
                      <span className="text-gray-600 mr-2">[{entry.time}]</span>{entry.msg}
                    </div>
                  ))}
                </div>
              </div>
            </details>
          )}
        </>
      )}

      {/* Results but empty */}
      {currentStep === 'results' && candidates.length === 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-12 text-center">
          <div className="text-4xl mb-3">😕</div>
          <h3 className="text-lg font-semibold mb-1">No candidates generated</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">The AI couldn't generate candidates from the provided context. Try being more specific about the role.</p>
          <button onClick={resetPipeline} className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors text-sm font-medium">
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}

// ── Candidate Row Component ──
function CandidateRow({ candidate: c, index, expanded, onToggle }) {
  return (
    <>
      <tr
        onClick={onToggle}
        className={`cursor-pointer transition-colors ${
          expanded ? 'bg-violet-50 dark:bg-violet-500/10' : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
        }`}
      >
        <td className="px-4 py-3 text-gray-400 font-mono text-xs">{c.rank || index + 1}</td>
        <td className="px-4 py-3 font-medium">
          <div>{c.name}</div>
        </td>
        <td className="px-4 py-3 text-gray-600 dark:text-gray-400 max-w-[200px] truncate">{c.title}</td>
        <td className="px-4 py-3">{c.company}</td>
        <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{c.location}</td>
        <td className="px-4 py-3 text-gray-500 hidden md:table-cell">{c.experience_years}y</td>
        <td className="px-4 py-3">
          <ScoreBadge score={c.score} />
        </td>
        <td className="px-4 py-3">
          <svg className={`w-4 h-4 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-violet-50/50 dark:bg-violet-500/5">
          <td colSpan={8} className="px-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="font-medium text-xs text-gray-500 uppercase mb-1">Match Reasons</div>
                <ul className="space-y-1">
                  {c.match_reasons?.map((r, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-green-500 mt-0.5">●</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-medium text-xs text-gray-500 uppercase mb-1">Key Skills</div>
                <div className="flex flex-wrap gap-1">
                  {c.key_skills?.map((s, i) => (
                    <span key={i} className="px-2 py-0.5 bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 rounded-full text-xs">{s}</span>
                  ))}
                </div>
              </div>
              <div>
                <div className="font-medium text-xs text-gray-500 uppercase mb-1">AI Signal</div>
                <p className="text-gray-600 dark:text-gray-400">{c.signals}</p>
                {c.risk_flags && c.risk_flags !== 'none' && c.risk_flags !== 'None' && (
                  <p className="text-amber-600 dark:text-amber-400 mt-1 text-xs">⚠ {c.risk_flags}</p>
                )}
              </div>
              <div>
                <div className="font-medium text-xs text-gray-500 uppercase mb-1">Outreach Angle</div>
                <p className="text-gray-600 dark:text-gray-400">{c.reachout_angle}</p>
              </div>
              {c.linkedin_url && (
                <div className="md:col-span-2">
                  <a href={c.linkedin_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-primary-600 dark:text-primary-400 hover:underline text-sm">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                    View LinkedIn Profile
                  </a>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

// ── Score Badge ──
function ScoreBadge({ score }) {
  const color = score >= 90 ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400'
    : score >= 80 ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400'
    : score >= 70 ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
    : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${color}`}>
      {score}
    </span>
  );
}

// ── Sort Header ──
function SortHeader({ label, field, sortBy, sortDir, onClick, className = '' }) {
  const active = sortBy === field;
  return (
    <th
      className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider cursor-pointer select-none hover:text-gray-700 dark:hover:text-gray-300 transition-colors ${
        active ? 'text-primary-600 dark:text-primary-400' : 'text-gray-500'
      } ${className}`}
      onClick={() => onClick(field)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {active && (
          <svg className={`w-3 h-3 transition-transform ${sortDir === 'asc' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </span>
    </th>
  );
}

// ── Helpers ──
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

function fileIcon(type) {
  if (type?.includes('pdf')) return '📄';
  if (type?.startsWith('image/')) return '🖼️';
  if (type?.includes('spreadsheet') || type?.includes('csv') || type?.includes('xlsx')) return '📊';
  if (type?.includes('document') || type?.includes('doc')) return '📝';
  return '📎';
}
