// main.js — Entry point: imports all modules, orchestrates, and wires events

import { state } from './state.js';
import { templates, allPlatformKeys, platformTitles, platformNames } from './platforms.js';
import { buildQuery, usesNativeSearch, getNativeSearchUrl } from './search.js';
import { initDatabase, loadSavedSearches, saveSearch as dbSaveSearch, deleteSavedSearch as dbDeleteSavedSearch, logActivity } from './database.js';
import {
    escapeHtml, showToast, displayQuery, updateCurrentQuery, copyQuery,
    updateOpenButton, updateStats, renderSavedSearches, showGuide, closeGuide,
    closeGuideOnOverlay, checkFirstVisit, toggleDarkMode, updateDarkModeIcon,
    toggleCompanyList, updateSelectedCompaniesDisplay, removeCompany,
    focusTargetCompaniesSection, updateSelectedTitles, toggleSeniority,
    toggleSignalsSection, toggleSignalOption, toggleDiversityOption,
    toggleCheatsheet, toggleDiversitySection, toggleProfileSimilarSection,
    toggleCompanySection, toggleTechStackSection, generateEmailTemplate,
    setEmailTone, regenerateEmail, copyEmail, showFieldHelp, getPlatformIcon,
    addSingleAiCompany, addAllAiCompanies, addSingleTechStackCompany,
    addAllTechStackCompanies
} from './ui.js';
import { UserIdentity } from './identity.js';
import { SlackNotifier } from './slack.js';
import { FileManager } from './files.js';
import {
    optimizeQueryWithAI, useOptimizedQuery, getAiCompanySuggestions,
    getTechStackCompanySuggestions, getCompaniesByTechSuggestions,
    refreshTechStackSuggestions, handleProfilePdfUpload, analyzeProfileFromPaste,
    generateAIEmail, generateAIEmailWithOptions, getAISuggestions,
    runAiScout
} from './ai.js';

// ── DB callback bundle (passed into database.js functions) ───────
const dbCallbacks = { renderSavedSearches, updateStats };

// ── Slack notifier singleton ─────────────────────────────────────
const slackNotifier = new SlackNotifier();

// ── File manager singleton ───────────────────────────────────────
const fileManager = new FileManager();

// ── Platform switching ───────────────────────────────────────────

function setupPlatformTabs() {
    document.querySelectorAll('.platform-tab').forEach(tab => {
        tab.addEventListener('click', () => switchPlatform(tab.dataset.platform));
    });
}

function switchPlatform(platform) {
    state.currentPlatform = platform;
    document.querySelectorAll('.platform-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.platform === platform));

    allPlatformKeys.forEach(p => document.querySelectorAll(`.${p}-field`).forEach(el => el.classList.add('hidden')));
    document.querySelectorAll(`.${platform}-field`).forEach(el => el.classList.remove('hidden'));

    document.getElementById('platform-title').textContent = platformTitles[platform] || 'Search Profiles';
    document.getElementById('resultsSection').classList.add('hidden');
    document.getElementById('emailSection').classList.add('hidden');

    const jobTitle = document.getElementById('jobTitle').value.trim();
    const includeKeywords = document.getElementById('includeKeywords').value.trim();
    if (jobTitle || includeKeywords) {
        const newQuery = buildQuery(platform);
        if (newQuery) {
            state.currentQuery = newQuery;
            document.getElementById('queryText').value = state.currentQuery;
            document.getElementById('resultsSection').classList.remove('hidden');
            document.getElementById('emailSection').classList.remove('hidden');
            generateEmailTemplate();
            updateOpenButton();
        }
    }
}

// ── Search generation ────────────────────────────────────────────

function generateSearch() {
    state.currentJobTitle = document.getElementById('jobTitle').value.trim();
    state.currentQuery = buildQuery(state.currentPlatform);
    displayQuery(state.currentQuery);
    generateEmailTemplate();
    state.searchCount++;
    localStorage.setItem('talentScoutSearchCount', state.searchCount.toString());
    updateStats();
    updateOpenButton();
    logActivity('generate_search', `Generated search for ${state.currentJobTitle || 'untitled'} on ${state.currentPlatform}`);
}

function openSearch() {
    let url;
    if (usesNativeSearch(state.currentPlatform)) {
        url = getNativeSearchUrl(state.currentPlatform, state.currentQuery);
    } else {
        url = `https://www.google.com/search?q=${encodeURIComponent(state.currentQuery)}`;
    }
    window.open(url, '_blank');
}

function openPlatformSearch(platform) {
    const query = buildQuery(platform);
    let url;
    if (usesNativeSearch(platform)) {
        url = getNativeSearchUrl(platform, query);
    } else {
        url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    }
    window.open(url, '_blank');
}

// ── Templates ────────────────────────────────────────────────────

function onTemplateSelect(selectEl) {
    const value = selectEl.value;
    if (value) loadTemplate(value);
}

function loadTemplate(templateName) {
    const template = templates[templateName];
    if (!template) return;
    document.getElementById('jobTitle').value = template.jobTitle || '';
    document.getElementById('location').value = template.location || '';
    document.getElementById('includeKeywords').value = template.includeKeywords || '';
    document.getElementById('excludeKeywords').value = template.excludeKeywords || '';
    const selectEl = document.getElementById('quickTemplatesSelect');
    if (selectEl) selectEl.value = templateName;

    if (template.customQuery) {
        state.currentJobTitle = template.jobTitle || '';
        state.currentQuery = template.customQuery;
        displayQuery(state.currentQuery);
        generateEmailTemplate();
        state.searchCount++;
        localStorage.setItem('talentScoutSearchCount', state.searchCount.toString());
        updateStats();
    } else {
        generateSearch();
    }
}

// ── Saved search operations ──────────────────────────────────────

function saveSearchHandler() {
    dbSaveSearch(dbCallbacks);
}

function deleteSavedSearch(id) {
    dbDeleteSavedSearch(id, dbCallbacks);
}

function loadSavedSearch(id) {
    const search = state.savedSearches.find(s => s.id === id || s.id === parseInt(id));
    if (!search) return;

    switchPlatform(search.platform);

    if (search.formData) {
        document.getElementById('jobTitle').value = search.formData.jobTitle || '';
        document.getElementById('location').value = search.formData.location || '';
        document.getElementById('currentEmployer').value = search.formData.currentEmployer || '';
        document.getElementById('education').value = search.formData.education || '';
        document.getElementById('skills').value = search.formData.skills || '';
        document.getElementById('tags').value = search.formData.tags || '';
        document.getElementById('bio').value = search.formData.bio || '';
        document.getElementById('includeKeywords').value = search.formData.includeKeywords || '';
        document.getElementById('excludeKeywords').value = search.formData.excludeKeywords || '';
        document.getElementById('includeSimilar').checked = search.formData.includeSimilar !== false;

        if (search.formData.selectedCountries) {
            const countrySelect = document.getElementById('country');
            Array.from(countrySelect.options).forEach(opt => {
                opt.selected = search.formData.selectedCountries.includes(opt.value);
            });
        }
        if (search.formData.selectedCompanies) {
            state.selectedCompanies = [...search.formData.selectedCompanies];
            updateSelectedCompaniesDisplay();
        }
        if (search.formData.selectedSimilarTitles) {
            state.selectedSimilarTitles = [...search.formData.selectedSimilarTitles];
            updateSelectedTitles();
        }
        if (search.formData.selectedSeniorityLevels) {
            state.selectedSeniorityLevels = [...search.formData.selectedSeniorityLevels];
            document.querySelectorAll('.seniority-chip').forEach(chip => {
                chip.classList.toggle('selected', state.selectedSeniorityLevels.includes(chip.dataset.level));
            });
        }
        if (search.formData.selectedSignals) {
            state.selectedSignals = [...search.formData.selectedSignals];
            document.querySelectorAll('.signal-checkbox').forEach(cb => {
                const isSelected = state.selectedSignals.includes(cb.value);
                cb.checked = isSelected;
                cb.closest('.signal-option').classList.toggle('selected', isSelected);
            });
        }
        if (search.formData.githubHireable !== undefined) {
            const el = document.getElementById('githubHireable');
            if (el) el.checked = search.formData.githubHireable;
        }
        if (search.formData.githubActiveContributor !== undefined) {
            const el = document.getElementById('githubActiveContributor');
            if (el) el.checked = search.formData.githubActiveContributor;
        }
        if (search.formData.githubHasWebsite !== undefined) {
            const el = document.getElementById('githubHasWebsite');
            if (el) el.checked = search.formData.githubHasWebsite;
        }
        state.currentJobTitle = search.formData.jobTitle || '';
    }

    state.currentQuery = search.query;
    displayQuery(search.query);
    generateEmailTemplate();
    document.querySelector('.search-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ── Title suggestions ────────────────────────────────────────────

function addSuggestion(title) {
    if (!state.selectedSimilarTitles.includes(title)) {
        state.selectedSimilarTitles.push(title);
        updateSelectedTitles();
    }
    generateSearch();
}

function removeSimilarTitle(title) {
    state.selectedSimilarTitles = state.selectedSimilarTitles.filter(t => t !== title);
    updateSelectedTitles();
    if (state.currentQuery) generateSearch();
}

// ── Profile suggestions ──────────────────────────────────────────

function applyProfileSuggestions() {
    if (!state.lastProfileAnalysis) return;
    const { jobTitle, includeKeywords, targetCompanies, query } = state.lastProfileAnalysis;
    if (jobTitle) document.getElementById('jobTitle').value = jobTitle;
    if (includeKeywords) document.getElementById('includeKeywords').value = includeKeywords;
    if (targetCompanies.length) {
        targetCompanies.forEach(c => {
            if (!state.selectedCompanies.includes(c)) state.selectedCompanies.push(c);
        });
        updateSelectedCompaniesDisplay();
    }
    if (query) {
        state.currentPlatform = 'linkedin';
        document.querySelectorAll('.platform-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.platform === 'linkedin'));
        allPlatformKeys.forEach(p => document.querySelectorAll(`.${p}-field`).forEach(el => el.classList.add('hidden')));
        document.querySelectorAll('.linkedin-field').forEach(el => el.classList.remove('hidden'));
        document.getElementById('platform-title').textContent = 'Search LinkedIn Profiles';
        state.currentQuery = query;
        state.currentJobTitle = jobTitle || '';
        displayQuery(query);
        generateEmailTemplate();
        document.getElementById('resultsSection').classList.remove('hidden');
        document.getElementById('emailSection').classList.remove('hidden');
    }
}

function copyProfileQuery(ev) {
    if (!state.lastProfileAnalysis || !state.lastProfileAnalysis.query) return;
    navigator.clipboard.writeText(state.lastProfileAnalysis.query).then(() => {
        const btn = ev && ev.target ? ev.target : document.querySelector('.profile-result-actions .btn-secondary');
        if (btn) {
            const orig = btn.textContent;
            btn.textContent = 'Copied!';
            setTimeout(() => { btn.textContent = orig; }, 2000);
        }
    });
}

// ── Clear form ───────────────────────────────────────────────────

function clearForm() {
    document.querySelectorAll('.form-input, .form-select').forEach(el => { el.value = ''; });
    document.getElementById('includeSimilar').checked = true;
    const countrySelect = document.getElementById('country');
    Array.from(countrySelect.options).forEach(opt => { opt.selected = opt.value === 'ca'; });

    document.querySelectorAll('.seniority-chip').forEach(chip => {
        chip.classList.toggle('selected', chip.dataset.level === 'senior');
    });
    state.selectedSeniorityLevels = ['senior'];

    const githubHireable = document.getElementById('githubHireable');
    const githubActiveContributor = document.getElementById('githubActiveContributor');
    const githubHasWebsite = document.getElementById('githubHasWebsite');
    if (githubHireable) githubHireable.checked = true;
    if (githubActiveContributor) githubActiveContributor.checked = false;
    if (githubHasWebsite) githubHasWebsite.checked = false;

    document.querySelectorAll('.signal-checkbox').forEach(cb => { cb.checked = false; cb.closest('.signal-option').classList.remove('selected'); });
    state.selectedSignals = [];
    document.querySelectorAll('.diversity-checkbox').forEach(cb => { cb.checked = false; cb.closest('.diversity-option').classList.remove('selected'); });
    document.querySelectorAll('.company-list-card').forEach(c => c.classList.remove('selected'));
    state.selectedCompanyLists = [];
    state.selectedCompanies = [];
    updateSelectedCompaniesDisplay();
    state.selectedSimilarTitles = [];
    updateSelectedTitles();
    document.getElementById('resultsSection').classList.add('hidden');
    document.getElementById('emailSection').classList.add('hidden');
    document.getElementById('aiEmailOptions').classList.add('hidden');
    document.getElementById('suggestionsPanel').classList.add('hidden');

    document.getElementById('candidateName').value = '';
    document.getElementById('specificSkill').value = '';
    document.getElementById('aiEmailTone').value = 'professional';

    document.querySelectorAll('.tone-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector('.tone-btn[data-tone="professional"]').classList.add('active');
    state.currentEmailTone = 'professional';
    state.currentQuery = '';
    state.currentJobTitle = '';
}

// ── Stub: updateSearchTips (removed feature, kept for HTML compat) ──
function updateSearchTips() {
    // Search Quality Tips section was removed; stub kept for oninput handlers
}

// ── Slack ────────────────────────────────────────────────────────

function sendSlackSearchSummary() {
    const target = document.getElementById('slackTarget').value.trim();
    slackNotifier.sendSearchSummary(target);
}

// ── File management ──────────────────────────────────────────────

async function uploadResumeFile(file) {
    if (!file) return;
    try {
        const analysis = state.lastProfileAnalysis || null;
        const record = await fileManager.uploadResume(file, analysis, (progress) => {
            showToast(`Uploading: ${progress.percentage}%`, 1000);
        });
        showToast('Resume saved to library!');
        await fileManager.renderResumeLibrary();
        return record;
    } catch (err) {
        console.error('Upload error:', err);
        // Non-fatal: the analysis still works even if upload fails
    }
}

async function deleteResume(id) {
    if (!confirm('Delete this resume?')) return;
    try {
        await fileManager.deleteResume(id);
        await fileManager.renderResumeLibrary();
        showToast('Resume deleted');
    } catch (err) {
        alert('Failed to delete: ' + err.message);
    }
}

function sendSlackNotification(searchId) {
    const target = document.getElementById('slackTarget').value.trim();
    const search = state.savedSearches.find(s => s.id === searchId || s.id === parseInt(searchId));
    if (search) slackNotifier.notifyMatch(target, search);
}

// ── PDF.js worker init ───────────────────────────────────────────

function initPdfJs() {
    if (typeof pdfjsLib !== 'undefined') {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
}

// ── App initialization ───────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {
    initPdfJs();
    setupPlatformTabs();
    updateStats();
    if (state.isDarkMode) {
        document.body.classList.add('dark-mode');
        updateDarkModeIcon();
    }
    checkFirstVisit();
    await initDatabase(dbCallbacks);

    // Initialize user identity (Phase 3a)
    const identity = new UserIdentity();
    await identity.init();

    // Initialize file manager and load resume library (Phase 3c)
    await fileManager.init();
    await fileManager.renderResumeLibrary();
});

// ── Expose functions to window for inline HTML handlers ──────────
// (preserves backward compatibility with onclick="..." attributes)

Object.assign(window, {
    // Orchestration (main.js)
    switchPlatform, generateSearch, openSearch, openPlatformSearch,
    onTemplateSelect, loadTemplate, loadSavedSearch, clearForm,
    addSuggestion, removeSimilarTitle, applyProfileSuggestions, copyProfileQuery,
    saveSearch: saveSearchHandler, deleteSavedSearch, updateSearchTips,

    // UI (ui.js)
    showGuide, closeGuide, closeGuideOnOverlay, toggleDarkMode,
    toggleCompanyList, removeCompany, focusTargetCompaniesSection,
    updateSelectedCompaniesDisplay, updateSelectedTitles, showFieldHelp,
    toggleSeniority, toggleSignalOption, toggleDiversityOption,
    toggleSignalsSection, toggleCheatsheet, toggleDiversitySection,
    toggleProfileSimilarSection, toggleCompanySection, toggleTechStackSection,
    setEmailTone, regenerateEmail, copyEmail, copyQuery,
    updateCurrentQuery, escapeHtml,
    addSingleAiCompany, addAllAiCompanies,
    addSingleTechStackCompany, addAllTechStackCompanies,

    // AI (ai.js)
    optimizeQueryWithAI, useOptimizedQuery,
    getAiCompanySuggestions, getTechStackCompanySuggestions,
    getCompaniesByTechSuggestions, refreshTechStackSuggestions,
    handleProfilePdfUpload, analyzeProfileFromPaste,
    generateAIEmail, generateAIEmailWithOptions, getAISuggestions,
    runAiScout,
    sendSlackSearchSummary, sendSlackNotification,
    uploadResumeFile, deleteResume,
});
