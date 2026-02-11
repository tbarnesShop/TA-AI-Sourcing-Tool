import { create } from 'zustand';

export const useSearchStore = create((set, get) => ({
  currentPlatform: 'linkedin',
  currentQuery: '',
  currentJobTitle: '',
  optimizedQuery: '',
  savedSearches: [],
  searchCount: parseInt(localStorage.getItem('talentScoutSearchCount') || '0'),

  // Selections
  selectedCompanyLists: [],
  selectedCompanies: [],
  selectedSimilarTitles: [],
  selectedSeniorityLevels: ['senior'],
  selectedSignals: [],

  // Form
  formData: {
    jobTitle: '',
    location: '',
    currentEmployer: '',
    education: '',
    skills: '',
    tags: '',
    bio: '',
    includeKeywords: '',
    excludeKeywords: '',
    includeSimilar: true,
    githubHireable: true,
    githubActiveContributor: false,
    githubHasWebsite: false,
    selectedCountries: ['ca'],
  },

  // Email
  currentEmailTone: 'professional',
  emailContent: '',

  // AI
  aiSuggestedCompanies: [],
  techStackSuggestedCompanies: [],
  lastTechStackSearch: null,
  lastProfileAnalysis: null,

  // ── Actions ──
  setPlatform: (p) => set({ currentPlatform: p }),
  setQuery: (q) => set({ currentQuery: q }),
  setJobTitle: (t) => set({ currentJobTitle: t }),
  setOptimizedQuery: (q) => set({ optimizedQuery: q }),
  updateFormData: (u) => set(s => ({ formData: { ...s.formData, ...u } })),
  setSavedSearches: (ss) => set({ savedSearches: ss }),

  incrementSearchCount: () => {
    const n = get().searchCount + 1;
    localStorage.setItem('talentScoutSearchCount', n.toString());
    set({ searchCount: n });
  },

  toggleCompanyList: (name, companies) => {
    const { selectedCompanyLists: lists, selectedCompanies: sel } = get();
    if (lists.includes(name)) {
      set({
        selectedCompanyLists: lists.filter(l => l !== name),
        selectedCompanies: sel.filter(c => !companies.includes(c)),
      });
    } else {
      set({
        selectedCompanyLists: [...lists, name],
        selectedCompanies: [...new Set([...sel, ...companies])],
      });
    }
  },

  addCompany: (c) => {
    if (!get().selectedCompanies.includes(c)) set(s => ({ selectedCompanies: [...s.selectedCompanies, c] }));
  },
  removeCompany: (c) => set(s => ({ selectedCompanies: s.selectedCompanies.filter(x => x !== c) })),
  addAllCompanies: (cs) => {
    const cur = get().selectedCompanies;
    set({ selectedCompanies: [...new Set([...cur, ...cs])] });
  },

  setAiSuggestedCompanies: (c) => set({ aiSuggestedCompanies: c }),
  setTechStackSuggestedCompanies: (c) => set({ techStackSuggestedCompanies: c }),
  setLastTechStackSearch: (s) => set({ lastTechStackSearch: s }),

  addSimilarTitle: (t) => set(s => ({
    selectedSimilarTitles: s.selectedSimilarTitles.includes(t) ? s.selectedSimilarTitles : [...s.selectedSimilarTitles, t],
  })),
  removeSimilarTitle: (t) => set(s => ({
    selectedSimilarTitles: s.selectedSimilarTitles.filter(x => x !== t),
  })),

  toggleSeniority: (lv) => {
    const cur = get().selectedSeniorityLevels;
    set({ selectedSeniorityLevels: cur.includes(lv) ? cur.filter(l => l !== lv) : [...cur, lv] });
  },

  toggleSignal: (sig) => {
    const cur = get().selectedSignals;
    set({ selectedSignals: cur.includes(sig) ? cur.filter(s => s !== sig) : [...cur, sig] });
  },

  setEmailTone: (t) => set({ currentEmailTone: t }),
  setEmailContent: (c) => set({ emailContent: c }),
  setLastProfileAnalysis: (a) => set({ lastProfileAnalysis: a }),

  resetForm: () => set({
    currentQuery: '', currentJobTitle: '', optimizedQuery: '',
    selectedCompanyLists: [], selectedCompanies: [], selectedSimilarTitles: [],
    selectedSeniorityLevels: ['senior'], selectedSignals: [],
    currentEmailTone: 'professional', emailContent: '',
    aiSuggestedCompanies: [], techStackSuggestedCompanies: [],
    lastTechStackSearch: null, lastProfileAnalysis: null,
    formData: {
      jobTitle: '', location: '', currentEmployer: '', education: '', skills: '',
      tags: '', bio: '', includeKeywords: '', excludeKeywords: '', includeSimilar: true,
      githubHireable: true, githubActiveContributor: false, githubHasWebsite: false,
      selectedCountries: ['ca'],
    },
  }),
}));
