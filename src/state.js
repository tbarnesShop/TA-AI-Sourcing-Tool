// state.js — Centralized application state (mutable singleton)

export const state = {
    currentPlatform: 'linkedin',
    currentQuery: '',
    savedSearches: [],
    selectedSimilarTitles: [],
    searchCount: parseInt(localStorage.getItem('talentScoutSearchCount') || '0'),
    isDarkMode: localStorage.getItem('talentScoutDarkMode') === 'true',
    currentEmailTone: 'professional',
    currentJobTitle: '',
    selectedCompanyLists: [],
    selectedCompanies: [],
    selectedSeniorityLevels: ['senior'],
    selectedSignals: [],

    // Database handle
    searchesDB: null,

    // AI suggestion state
    aiSuggestedCompanies: [],
    techStackSuggestedCompanies: [],
    lastTechStackSearch: null,
    lastProfileAnalysis: null,
    optimizedQuery: '',

    // User identity (populated in Phase 3)
    user: null,

    reset() {
        this.currentQuery = '';
        this.currentJobTitle = '';
        this.currentEmailTone = 'professional';
        this.selectedCompanyLists = [];
        this.selectedCompanies = [];
        this.selectedSimilarTitles = [];
        this.selectedSeniorityLevels = ['senior'];
        this.selectedSignals = [];
        this.aiSuggestedCompanies = [];
        this.techStackSuggestedCompanies = [];
        this.lastTechStackSearch = null;
        this.lastProfileAnalysis = null;
        this.optimizedQuery = '';
    }
};
