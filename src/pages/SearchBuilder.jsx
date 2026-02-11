import { useState, useEffect, useCallback } from 'react';
import { useSearchStore } from '../stores/searchStore';
import { useAppStore } from '../stores/appStore';
import { initCollections, getSavedSearches, createSavedSearch, deleteSavedSearch } from '../services/database';
import { buildQuery, getSearchUrl, getTitleSuggestions } from '../data/searchLogic';
import { platformConfig, allPlatformKeys, templates, emailTemplates, companyLists, companyListLabels, seniorityLabels, signalLabels, diversityTerms, countryCodes } from '../data/platforms';
import { optimizeQuery, suggestCompanies, suggestTechStackCompanies, analyzeProfile, generateEmail } from '../services/ai';
import LoadingDots from '../components/common/LoadingDots';

export default function SearchBuilder() {
  const store = useSearchStore();
  const showToast = useAppStore(s => s.showToast);
  const user = useAppStore(s => s.user);
  const [loading, setLoading] = useState({});
  const [aiText, setAiText] = useState({});
  const [selectedDiversity, setSelectedDiversity] = useState([]);
  const [companyPrompt, setCompanyPrompt] = useState('');
  const [techInput, setTechInput] = useState('');
  const [profileText, setProfileText] = useState('');
  const [emailOpts, setEmailOpts] = useState({ name: '', skill: '', show: false });

  useEffect(() => {
    initCollections();
    getSavedSearches().then(s => store.setSavedSearches(s));
  }, []);

  const doGenerate = useCallback(() => {
    const q = buildQuery(store.currentPlatform, store.formData, {
      selectedCompanies: store.selectedCompanies,
      selectedSeniorityLevels: store.selectedSeniorityLevels,
      selectedSimilarTitles: store.selectedSimilarTitles,
      selectedSignals: store.selectedSignals,
      selectedDiversityKeys: selectedDiversity,
    });
    store.setQuery(q);
    store.setJobTitle(store.formData.jobTitle);
    store.incrementSearchCount();
    if (store.formData.jobTitle) {
      store.setEmailContent(emailTemplates[store.currentEmailTone](store.formData.jobTitle));
    }
  }, [store, selectedDiversity]);

  const doSave = async () => {
    if (!store.currentQuery) return;
    try {
      await createSavedSearch({
        platform: store.currentPlatform,
        title: store.formData.jobTitle || 'Untitled',
        query: store.currentQuery,
        savedBy: user?.name || 'anonymous',
        formData: { ...store.formData, selectedCompanies: store.selectedCompanies, selectedSeniorityLevels: store.selectedSeniorityLevels, selectedSimilarTitles: store.selectedSimilarTitles, selectedSignals: store.selectedSignals },
      });
      store.setSavedSearches(await getSavedSearches());
      showToast('Search saved!');
    } catch (e) { showToast(e.message, 'error'); }
  };

  const doDelete = async (id) => {
    if (!confirm('Delete this saved search?')) return;
    await deleteSavedSearch(id);
    store.setSavedSearches(await getSavedSearches());
    showToast('Deleted');
  };

  const loadSearch = (s) => {
    store.setPlatform(s.platform || 'linkedin');
    if (s.formData) {
      store.updateFormData(s.formData);
      if (s.formData.selectedCompanies) s.formData.selectedCompanies.forEach(c => store.addCompany(c));
      if (s.formData.selectedSeniorityLevels) s.formData.selectedSeniorityLevels.forEach(l => { if (!store.selectedSeniorityLevels.includes(l)) store.toggleSeniority(l); });
    }
    store.setQuery(s.query);
    store.setJobTitle(s.formData?.jobTitle || '');
  };

  const doOptimize = async () => {
    if (!store.currentQuery) return;
    setLoading(l => ({ ...l, optimize: true }));
    try {
      const r = await optimizeQuery(store.currentQuery, store.currentJobTitle, store.currentPlatform, t => setAiText(a => ({ ...a, optimize: t })));
      const m = r.match(/QUERY:\s*(.+?)(?=EXPLANATION:|$)/s);
      if (m) store.setOptimizedQuery(m[1].trim());
    } catch (e) { showToast(e.message, 'error'); }
    setLoading(l => ({ ...l, optimize: false }));
  };

  const doSuggestCompanies = async () => {
    if (!companyPrompt) return;
    setLoading(l => ({ ...l, companies: true }));
    try {
      const r = await suggestCompanies(companyPrompt, t => setAiText(a => ({ ...a, companies: t })));
      store.setAiSuggestedCompanies(r.split(/[,;\n]/).map(s => s.trim()).filter(s => s.length > 0 && s.length < 80));
    } catch (e) { showToast(e.message, 'error'); }
    setLoading(l => ({ ...l, companies: false }));
  };

  const doAnalyze = async () => {
    if (!profileText || profileText.length < 20) return;
    setLoading(l => ({ ...l, profile: true }));
    try {
      const r = await analyzeProfile(profileText, '', t => setAiText(a => ({ ...a, profile: t })));
      const jt = r.match(/JOB_TITLE:\s*(.+?)(?=\n[A-Z_]+:|$)/s)?.[1]?.trim() || '';
      const kw = r.match(/INCLUDE_KEYWORDS:\s*(.+?)(?=\n[A-Z_]+:|$)/s)?.[1]?.trim() || '';
      const co = r.match(/TARGET_COMPANIES:\s*(.+?)(?=\n[A-Z_]+:|$)/s)?.[1]?.trim() || '';
      const fb = r.match(/FEEDBACK:\s*(.+?)(?=\n[A-Z_]+:|$)/s)?.[1]?.trim() || '';
      const bq = r.match(/BOOLEAN_QUERY:\s*(.+?)(?=\n|$)/s)?.[1]?.trim() || '';
      store.setLastProfileAnalysis({ jobTitle: jt, includeKeywords: kw, targetCompanies: co !== 'none' ? co.split(',').map(s => s.trim()).filter(Boolean) : [], feedback: fb, query: bq });
    } catch (e) { showToast(e.message, 'error'); }
    setLoading(l => ({ ...l, profile: false }));
  };

  const doAiEmail = async () => {
    setLoading(l => ({ ...l, email: true }));
    try {
      await generateEmail(store.currentJobTitle, emailOpts.name || '[Candidate Name]', store.currentEmailTone, emailOpts.skill, t => store.setEmailContent(t));
    } catch (e) { showToast(e.message, 'error'); }
    setLoading(l => ({ ...l, email: false }));
  };

  const cfg = platformConfig[store.currentPlatform];
  const suggestions = store.formData.jobTitle ? getTitleSuggestions(store.formData.jobTitle) : [];

  return (
    <div className="space-y-6">
      {/* Platform Tabs */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-1.5 flex gap-1 overflow-x-auto">
        {allPlatformKeys.map(k => {
          const c = platformConfig[k];
          return (
            <button key={k} onClick={() => store.setPlatform(k)} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${store.currentPlatform === k ? 'bg-primary-500 text-white shadow-sm' : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400'}`}>
              <span>{c.icon}</span><span className="hidden sm:inline">{c.name}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Main Form ── */}
        <div className="lg:col-span-2 space-y-6">
          <Card title={`Search ${cfg.name} Profiles`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Job Title" value={store.formData.jobTitle} onChange={v => store.updateFormData({ jobTitle: v })} placeholder="e.g. Software Engineer" />
              <Input label="Location" value={store.formData.location} onChange={v => store.updateFormData({ location: v })} placeholder="e.g. Toronto" />
              <Input label="Include Keywords" value={store.formData.includeKeywords} onChange={v => store.updateFormData({ includeKeywords: v })} placeholder="Ruby, Python, React" full />
              <Input label="Exclude Keywords" value={store.formData.excludeKeywords} onChange={v => store.updateFormData({ excludeKeywords: v })} placeholder="recruiter, HR" full />
              {store.currentPlatform === 'linkedin' && (
                <>
                  <Input label="Current Employer" value={store.formData.currentEmployer} onChange={v => store.updateFormData({ currentEmployer: v })} placeholder="Google, Meta" />
                  <Select label="Education" value={store.formData.education} onChange={v => store.updateFormData({ education: v })} options={[['', 'Any'], ['bachelor', "Bachelor's"], ['master', "Master's"], ['phd', 'PhD']]} />
                </>
              )}
              {store.currentPlatform === 'github' && (
                <Input label="Languages / Skills" value={store.formData.skills} onChange={v => store.updateFormData({ skills: v })} placeholder="Ruby, Go, TypeScript" full />
              )}
            </div>

            {/* Country */}
            <div className="mt-4">
              <label className="block text-sm font-medium mb-1.5">Countries</label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(countryCodes).map(([code, name]) => (
                  <button key={code} onClick={() => {
                    const cur = store.formData.selectedCountries || [];
                    store.updateFormData({ selectedCountries: cur.includes(code) ? cur.filter(c => c !== code) : [...cur, code] });
                  }} className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${(store.formData.selectedCountries || []).includes(code) ? 'bg-primary-500 text-white border-primary-500' : 'border-gray-300 dark:border-gray-600 hover:border-primary-400'}`}>
                    {name}
                  </button>
                ))}
              </div>
            </div>

            {/* Seniority */}
            <div className="mt-4">
              <label className="block text-sm font-medium mb-1.5">Seniority Level</label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(seniorityLabels).map(([k, label]) => (
                  <button key={k} onClick={() => store.toggleSeniority(k)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${store.selectedSeniorityLevels.includes(k) ? 'bg-primary-500 text-white border-primary-500' : 'border-gray-300 dark:border-gray-600 hover:border-primary-400'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Signals */}
            <div className="mt-4">
              <label className="block text-sm font-medium mb-1.5">Candidate Signals</label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(signalLabels).map(([k, label]) => (
                  <button key={k} onClick={() => store.toggleSignal(k)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${store.selectedSignals.includes(k) ? 'bg-blue-500 text-white border-blue-500' : 'border-gray-300 dark:border-gray-600 hover:border-blue-400'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Diversity */}
            <div className="mt-4">
              <label className="block text-sm font-medium mb-1.5">Diversity Sourcing</label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(diversityTerms).map(([k, { label }]) => (
                  <button key={k} onClick={() => setSelectedDiversity(d => d.includes(k) ? d.filter(x => x !== k) : [...d, k])} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${selectedDiversity.includes(k) ? 'bg-purple-500 text-white border-purple-500' : 'border-gray-300 dark:border-gray-600 hover:border-purple-400'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Similar Titles */}
            {store.formData.includeSimilar && suggestions.length > 0 && (
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1.5">Similar Titles</label>
                <div className="flex flex-wrap gap-2">
                  {suggestions.slice(0, 10).map(t => (
                    <button key={t} onClick={() => store.selectedSimilarTitles.includes(t) ? store.removeSimilarTitle(t) : store.addSimilarTitle(t)} className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${store.selectedSimilarTitles.includes(t) ? 'bg-primary-500 text-white border-primary-500' : 'border-gray-300 dark:border-gray-600 hover:border-primary-400'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Templates */}
            <div className="mt-4">
              <label className="block text-sm font-medium mb-1.5">Quick Templates</label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(templates).map(([k, t]) => (
                  <button key={k} onClick={() => { store.updateFormData({ jobTitle: t.jobTitle, location: t.location, includeKeywords: t.includeKeywords, excludeKeywords: t.excludeKeywords }); setTimeout(doGenerate, 50); }} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                    {t.jobTitle}
                  </button>
                ))}
              </div>
            </div>

            {/* Generate */}
            <div className="mt-6 flex gap-3">
              <button onClick={doGenerate} className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold transition-colors">
                Generate Search
              </button>
              <button onClick={() => { store.resetForm(); setSelectedDiversity([]); }} className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                Clear
              </button>
            </div>
          </Card>

          {/* Company Targeting */}
          <Card title="Target Companies">
            <div className="flex flex-wrap gap-2 mb-4">
              {Object.entries(companyLists).map(([k, cos]) => (
                <button key={k} onClick={() => store.toggleCompanyList(k, cos)} className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${store.selectedCompanyLists.includes(k) ? 'bg-primary-500 text-white border-primary-500' : 'border-gray-300 dark:border-gray-600 hover:border-primary-400'}`}>
                  {companyListLabels[k]}
                </button>
              ))}
            </div>
            {store.selectedCompanies.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {store.selectedCompanies.map(c => (
                  <span key={c} className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-xs">
                    {c} <button onClick={() => store.removeCompany(c)} className="hover:text-red-500">&times;</button>
                  </span>
                ))}
              </div>
            )}
            {/* AI Company Suggestions */}
            <div className="flex gap-2 mt-3">
              <input value={companyPrompt} onChange={e => setCompanyPrompt(e.target.value)} placeholder="Describe target companies..." className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm" />
              <button onClick={doSuggestCompanies} disabled={loading.companies} className="px-4 py-2 bg-primary-500 text-white rounded-lg text-sm font-medium hover:bg-primary-600 disabled:opacity-50">
                {loading.companies ? 'Finding...' : 'AI Suggest'}
              </button>
            </div>
            {store.aiSuggestedCompanies.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {store.aiSuggestedCompanies.map(c => (
                  <button key={c} onClick={() => store.addCompany(c)} className="px-2.5 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors">
                    + {c}
                  </button>
                ))}
              </div>
            )}
          </Card>

          {/* Results */}
          {store.currentQuery && (
            <Card title="Generated Query">
              <textarea value={store.currentQuery} onChange={e => store.setQuery(e.target.value)} rows={4} className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-mono resize-none" />
              <div className="flex flex-wrap gap-2 mt-3">
                <button onClick={() => { navigator.clipboard.writeText(store.currentQuery); showToast('Copied!'); }} className="px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-700">
                  Copy
                </button>
                <a href={getSearchUrl(store.currentPlatform, store.currentQuery)} target="_blank" rel="noopener" className="px-4 py-2 bg-primary-500 text-white rounded-lg text-sm font-medium hover:bg-primary-600">
                  Open in {cfg.native ? cfg.name : 'Google'} ↗
                </a>
                <button onClick={doOptimize} disabled={loading.optimize} className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 disabled:opacity-50">
                  {loading.optimize ? 'Optimizing...' : 'AI Optimize'}
                </button>
                <button onClick={doSave} className="px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-700">
                  Save Search
                </button>
              </div>
              {store.optimizedQuery && (
                <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                  <p className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-2">AI-Optimized Query:</p>
                  <p className="text-sm font-mono">{store.optimizedQuery}</p>
                  <button onClick={() => { store.setQuery(store.optimizedQuery); store.setOptimizedQuery(''); showToast('Applied!'); }} className="mt-2 px-3 py-1.5 bg-blue-500 text-white rounded-lg text-xs font-medium">
                    Use This
                  </button>
                </div>
              )}
            </Card>
          )}

          {/* Email */}
          {store.currentJobTitle && store.currentQuery && (
            <Card title="Outreach Email">
              <div className="flex flex-wrap gap-2 mb-4">
                {['professional', 'casual', 'enthusiastic', 'concise'].map(t => (
                  <button key={t} onClick={() => { store.setEmailTone(t); store.setEmailContent(emailTemplates[t](store.currentJobTitle)); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${store.currentEmailTone === t ? 'bg-primary-500 text-white' : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'}`}>
                    {t}
                  </button>
                ))}
                <button onClick={() => setEmailOpts(o => ({ ...o, show: !o.show }))} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 hover:bg-purple-200">
                  AI Generate
                </button>
              </div>
              {emailOpts.show && (
                <div className="flex gap-2 mb-3">
                  <input placeholder="Candidate name" value={emailOpts.name} onChange={e => setEmailOpts(o => ({ ...o, name: e.target.value }))} className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm" />
                  <input placeholder="Specific skill" value={emailOpts.skill} onChange={e => setEmailOpts(o => ({ ...o, skill: e.target.value }))} className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm" />
                  <button onClick={doAiEmail} disabled={loading.email} className="px-4 py-2 bg-purple-500 text-white rounded-lg text-sm font-medium hover:bg-purple-600 disabled:opacity-50">
                    {loading.email ? '...' : 'Generate'}
                  </button>
                </div>
              )}
              <pre className="whitespace-pre-wrap text-sm p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">{store.emailContent || emailTemplates[store.currentEmailTone](store.currentJobTitle)}</pre>
              <button onClick={() => { navigator.clipboard.writeText(store.emailContent || emailTemplates[store.currentEmailTone](store.currentJobTitle)); showToast('Email copied!'); }} className="mt-3 px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-700">
                Copy Email
              </button>
            </Card>
          )}

          {/* Profile Analyzer */}
          <Card title="Profile Analyzer">
            <textarea value={profileText} onChange={e => setProfileText(e.target.value)} rows={4} placeholder="Paste a resume or LinkedIn profile text..." className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm resize-none" />
            <button onClick={doAnalyze} disabled={loading.profile || profileText.length < 20} className="mt-3 px-4 py-2 bg-primary-500 text-white rounded-lg text-sm font-medium hover:bg-primary-600 disabled:opacity-50">
              {loading.profile ? 'Analyzing...' : 'Analyze Profile'}
            </button>
            {store.lastProfileAnalysis && (
              <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-xl space-y-2 text-sm">
                <p><strong>Job Title:</strong> {store.lastProfileAnalysis.jobTitle}</p>
                <p><strong>Keywords:</strong> {store.lastProfileAnalysis.includeKeywords}</p>
                {store.lastProfileAnalysis.targetCompanies.length > 0 && <p><strong>Companies:</strong> {store.lastProfileAnalysis.targetCompanies.join(', ')}</p>}
                <p><strong>Feedback:</strong> {store.lastProfileAnalysis.feedback}</p>
                {store.lastProfileAnalysis.query && (
                  <div className="mt-2">
                    <p className="font-medium">Suggested Query:</p>
                    <code className="text-xs block mt-1 p-2 bg-white dark:bg-gray-800 rounded">{store.lastProfileAnalysis.query}</code>
                    <button onClick={() => { store.setQuery(store.lastProfileAnalysis.query); showToast('Applied!'); }} className="mt-2 px-3 py-1 bg-primary-500 text-white rounded text-xs">Use This Query</button>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>

        {/* ── Sidebar ── */}
        <div className="space-y-6">
          <Card title={`Saved Searches (${store.savedSearches.length})`}>
            {store.savedSearches.length === 0 ? (
              <p className="text-sm text-gray-500">No saved searches yet.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {store.savedSearches.map(s => (
                  <div key={s.id} onClick={() => loadSearch(s)} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer transition-colors group">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span>{platformConfig[s.platform]?.icon || '🔍'}</span>
                        <span className="text-sm font-medium truncate">{s.title}</span>
                      </div>
                      <span className="text-xs text-gray-400">{s.savedBy || 'anonymous'}</span>
                    </div>
                    <button onClick={e => { e.stopPropagation(); doDelete(s.id); }} className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-all">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
      {title && <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-800"><h3 className="font-semibold text-sm">{title}</h3></div>}
      <div className="p-5">{children}</div>
    </div>
  );
}

function Input({ label, value, onChange, placeholder, full }) {
  return (
    <div className={full ? 'md:col-span-2' : ''}>
      <label className="block text-sm font-medium mb-1">{label}</label>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none" />
    </div>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)} className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}
