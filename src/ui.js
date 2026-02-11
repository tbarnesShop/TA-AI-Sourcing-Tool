// ui.js — DOM manipulation, display, and visual state

import { state } from './state.js';
import { emailTemplates, platformNames, companyLists } from './platforms.js';
import { usesNativeSearch } from './search.js';

// ── Utility ──────────────────────────────────────────────────────

export function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

export function getPlatformIcon(platform) {
    const icons = { linkedin: '🔗', github: '🐙', stackoverflow: '📚', twitter: '🐦', scholar: '🎓', dribbble: '🏀', behance: '🎨', kaggle: '📊', wellfound: '🚀', substack: '📝', devto: '💻', producthunt: '🔶', polywork: '◇', bluesky: '🦋', quora: '❓', speakerdeck: '📽️' };
    return icons[platform] || '🔍';
}

// ── Toast ────────────────────────────────────────────────────────

export function showToast(message, durationMs) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(() => { el.classList.remove('show'); }, durationMs == null ? 2500 : durationMs);
}

// ── Query display ────────────────────────────────────────────────

export function displayQuery(query) {
    document.getElementById('queryText').value = query;
    document.getElementById('resultsSection').classList.remove('hidden');
    document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function updateCurrentQuery(value) {
    state.currentQuery = value;
}

export function copyQuery() {
    navigator.clipboard.writeText(state.currentQuery).then(() => {
        const btn = document.querySelector('.copy-btn');
        btn.classList.add('copied');
        btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20,6 9,17 4,12"/></svg> Copied!';
        setTimeout(() => {
            btn.classList.remove('copied');
            btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Copy';
        }, 2000);
    });
}

// ── Open button label ────────────────────────────────────────────

export function updateOpenButton() {
    const btn = document.getElementById('openSearchBtn');
    if (usesNativeSearch(state.currentPlatform)) {
        const platformLabel = platformNames[state.currentPlatform] || state.currentPlatform;
        btn.innerHTML = `Open in ${platformLabel} <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`;
    } else {
        btn.innerHTML = `Open in Google <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`;
    }
}

// ── Stats ────────────────────────────────────────────────────────

export function updateStats() {
    document.getElementById('searchCount').textContent = state.searchCount;
    document.getElementById('savedCount').textContent = state.savedSearches.length;
}

// ── Saved searches list ──────────────────────────────────────────

export function renderSavedSearches() {
    const container = document.getElementById('savedSearchesList');
    if (state.savedSearches.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary); font-size: 14px;">No saved searches yet. Generate a search and click "Save" to add it here!</p>';
        return;
    }
    container.innerHTML = state.savedSearches.map(s => `
        <div class="saved-search-item" onclick="loadSavedSearch('${s.id}')">
            <div class="saved-search-info">
                <div class="saved-search-platform">${getPlatformIcon(s.platform)}</div>
                <div style="display: flex; flex-direction: column; gap: 2px;">
                    <span class="saved-search-text">${s.title}</span>
                    <span style="font-size: 11px; color: var(--text-secondary);">by ${s.savedBy || 'anonymous'}</span>
                </div>
            </div>
            <button class="saved-search-delete" onclick="event.stopPropagation(); deleteSavedSearch('${s.id}')" title="Delete">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
            </button>
        </div>
    `).join('');
}

// ── Guide modal ──────────────────────────────────────────────────

export function showGuide() {
    document.getElementById('guideModal').classList.add('visible');
    document.body.style.overflow = 'hidden';
}

export function closeGuide() {
    const modal = document.getElementById('guideModal');
    const dontShowAgain = document.getElementById('dontShowAgain').checked;
    if (dontShowAgain) localStorage.setItem('talentScoutHideGuide', 'true');
    modal.classList.remove('visible');
    document.body.style.overflow = '';
}

export function closeGuideOnOverlay(event) {
    if (event.target.id === 'guideModal') closeGuide();
}

export function checkFirstVisit() {
    if (!localStorage.getItem('talentScoutHideGuide')) showGuide();
}

// ── Dark mode ────────────────────────────────────────────────────

export function toggleDarkMode() {
    state.isDarkMode = !state.isDarkMode;
    document.body.classList.toggle('dark-mode', state.isDarkMode);
    localStorage.setItem('talentScoutDarkMode', state.isDarkMode.toString());
    updateDarkModeIcon();
}

export function updateDarkModeIcon() {
    const icon = document.getElementById('darkModeIcon');
    icon.innerHTML = state.isDarkMode
        ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>'
        : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
}

// ── Company selection ────────────────────────────────────────────

export function toggleCompanyList(element, listName) {
    element.classList.toggle('selected');
    const idx = state.selectedCompanyLists.indexOf(listName);
    if (idx > -1) {
        state.selectedCompanyLists.splice(idx, 1);
        state.selectedCompanies = state.selectedCompanies.filter(c => !companyLists[listName].includes(c));
    } else {
        state.selectedCompanyLists.push(listName);
        state.selectedCompanies = [...new Set([...state.selectedCompanies, ...companyLists[listName]])];
    }
    updateSelectedCompaniesDisplay();
}

export function updateSelectedCompaniesDisplay() {
    const container = document.getElementById('selectedCompanies');
    if (state.selectedCompanies.length > 0) {
        container.style.display = 'flex';
        container.innerHTML = '<span style="font-size: 12px; color: var(--text-secondary); width: 100%; margin-bottom: 8px;">Selected companies (used in your boolean search):</span>' +
            state.selectedCompanies.map(c => `<span class="company-chip">${c} <span class="remove" onclick="removeCompany('${c}')">×</span></span>`).join('');
    } else {
        container.style.display = 'none';
    }
}

export function removeCompany(company) {
    state.selectedCompanies = state.selectedCompanies.filter(c => c !== company);
    updateSelectedCompaniesDisplay();
}

export function focusTargetCompaniesSection() {
    const section = document.getElementById('targetCompaniesSection');
    const content = document.getElementById('companyContent');
    const icon = document.getElementById('companyIcon');
    if (!section) return;
    if (content && !content.classList.contains('open')) {
        content.classList.add('open');
        if (icon) icon.classList.add('open');
    }
    section.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ── Similar titles ───────────────────────────────────────────────

export function updateSelectedTitles() {
    const container = document.getElementById('similarTitlesContainer');
    const chipsEl = document.getElementById('selectedTitles');
    if (state.selectedSimilarTitles.length > 0) {
        container.classList.remove('hidden');
        chipsEl.innerHTML = state.selectedSimilarTitles.map(title =>
            `<span class="chip selected">${title}<span class="remove" onclick="removeSimilarTitle('${title}')">×</span></span>`
        ).join('');
    } else {
        container.classList.add('hidden');
    }
}

// ── Seniority / signals / diversity toggles ──────────────────────

export function toggleSeniority(element) {
    const level = element.dataset.level;
    element.classList.toggle('selected');
    if (element.classList.contains('selected')) {
        if (!state.selectedSeniorityLevels.includes(level)) state.selectedSeniorityLevels.push(level);
    } else {
        state.selectedSeniorityLevels = state.selectedSeniorityLevels.filter(l => l !== level);
    }
}

export function toggleSignalsSection() {
    document.getElementById('signalsContent').classList.toggle('open');
    document.getElementById('signalsIcon').classList.toggle('open');
}

export function toggleSignalOption(element) {
    element.classList.toggle('selected');
    const checkbox = element.querySelector('.signal-checkbox');
    const value = checkbox.value;
    if (element.classList.contains('selected')) {
        checkbox.checked = true;
        if (!state.selectedSignals.includes(value)) state.selectedSignals.push(value);
    } else {
        checkbox.checked = false;
        state.selectedSignals = state.selectedSignals.filter(s => s !== value);
    }
}

export function toggleDiversityOption(element) {
    element.classList.toggle('selected');
}

// ── Collapsible sections ─────────────────────────────────────────

export function toggleCheatsheet() {
    document.getElementById('cheatsheetContent').classList.toggle('open');
    document.getElementById('cheatsheetIcon').classList.toggle('open');
}

export function toggleDiversitySection() {
    document.getElementById('diversityContent').classList.toggle('open');
    document.getElementById('diversityIcon').classList.toggle('open');
}

export function toggleProfileSimilarSection() {
    document.getElementById('profileSimilarContent').classList.toggle('open');
    document.getElementById('profileSimilarIcon').classList.toggle('open');
}

export function toggleCompanySection() {
    document.getElementById('companyContent').classList.toggle('open');
    document.getElementById('companyIcon').classList.toggle('open');
}

export function toggleTechStackSection() {
    document.getElementById('techStackContent').classList.toggle('open');
    document.getElementById('techStackIcon').classList.toggle('open');
}

// ── Email ────────────────────────────────────────────────────────

export function generateEmailTemplate() {
    if (!state.currentJobTitle) {
        document.getElementById('emailSection').classList.add('hidden');
        return;
    }
    const template = emailTemplates[state.currentEmailTone](state.currentJobTitle);
    document.getElementById('emailTemplate').textContent = template;
    document.getElementById('emailSection').classList.remove('hidden');
}

export function setEmailTone(tone) {
    state.currentEmailTone = tone;
    document.querySelectorAll('.tone-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.tone === tone));
    generateEmailTemplate();
}

export function regenerateEmail() {
    const jt = state.currentJobTitle;
    const variations = {
        professional: [
            `Dear [Candidate Name],\n\nYour profile caught my attention while researching talented ${jt}s. At Shopify, we're constantly seeking exceptional individuals.\n\nWould you be available for a brief conversation?\n\nWarm regards,\n[Your Name]\nShopify`,
            `Hello [Candidate Name],\n\nI hope this message finds you well. I came across your profile and was impressed by your experience as a ${jt}.\n\nShopify is currently expanding our team, and I believe your background aligns well with our needs. Would you be open to exploring this opportunity?\n\nBest regards,\n[Your Name]\nShopify`,
            `Dear [Candidate Name],\n\nI'm reaching out from Shopify's Talent team. Your ${jt} experience and career trajectory are exactly what we look for.\n\nI'd welcome the chance to discuss how your skills could contribute to our mission of making commerce better for everyone.\n\nLooking forward to connecting,\n[Your Name]\nShopify`,
            `Hi [Candidate Name],\n\nYour background as a ${jt} stood out to me during my search for exceptional talent. At Shopify, we're building the future of commerce and are always looking for people like you.\n\nWould you have 15 minutes for a quick call this week?\n\nBest,\n[Your Name]\nShopify`
        ],
        casual: [
            `Hey [Candidate Name]!\n\nJust saw your profile and thought — this person would be awesome at Shopify! Want to grab a virtual coffee?\n\n[Your Name]\nShopify`,
            `Hi [Candidate Name]!\n\nI stumbled across your profile and had to reach out. Your ${jt} work looks really impressive!\n\nWe're hiring at Shopify and I think you'd be a great fit. Open to chatting?\n\nCheers,\n[Your Name]\nShopify`,
            `Hey there!\n\nSaw your profile and got excited — your ${jt} experience is exactly what we need at Shopify.\n\nNo pressure, but would love to tell you about what we're building. Coffee chat?\n\n[Your Name]\nShopify`,
            `Hi [Candidate Name]!\n\nQuick note — your background caught my eye and I think Shopify could be a great next step for you.\n\nWant to hear more? I promise to keep it brief!\n\n[Your Name]\nShopify`
        ],
        enthusiastic: [
            `Hi [Candidate Name]!\n\nWOW — your ${jt} experience is incredible! I couldn't pass up the opportunity to reach out.\n\nLet's chat?\n\n[Your Name]\nShopify`,
            `Hey [Candidate Name]!\n\nI'm so excited to reach out! Your work as a ${jt} is seriously impressive, and I immediately thought of Shopify.\n\nWe're doing amazing things here and I'd LOVE to tell you about it. Are you up for a call?\n\n[Your Name]\nShopify`,
            `Hi [Candidate Name]!\n\nOkay, I have to be honest — your profile made my day! Finding talented ${jt}s like you is exactly why I love my job.\n\nShopify would be lucky to have you. Can we talk?\n\n[Your Name]\nShopify`,
            `[Candidate Name]!\n\nJust found your profile and I'm genuinely thrilled! Your ${jt} journey is exactly the kind of story we love at Shopify.\n\nI'd be SO happy to share what we're working on. Interested?\n\n[Your Name]\nShopify`
        ],
        concise: [
            `[Candidate Name],\n\nHiring ${jt}s at Shopify. Saw your background — interested?\n\n[Your Name]`,
            `Hi [Candidate Name],\n\nShopify. ${jt} role. Your profile fits. Quick call?\n\n[Your Name]`,
            `[Candidate Name],\n\nImpressive ${jt} background. We're hiring at Shopify. Worth a conversation?\n\n[Your Name]`,
            `Hi,\n\nSaw your profile. Looking for ${jt}s at Shopify. Open to chat?\n\n[Your Name]`
        ]
    };
    const toneVariations = variations[state.currentEmailTone];
    document.getElementById('emailTemplate').textContent = toneVariations[Math.floor(Math.random() * toneVariations.length)];
}

export function copyEmail() {
    navigator.clipboard.writeText(document.getElementById('emailTemplate').textContent).then(() => alert('Email copied!'));
}

// ── Field help tooltip ───────────────────────────────────────────

export function showFieldHelp(field) {
    const helpTexts = {
        jobTitle: `<strong>Job Title Tips:</strong>
            <ul style="margin: 8px 0 0 16px; line-height: 1.6;">
                <li>Use the exact title candidates would have (e.g., "Software Engineer" not "coder")</li>
                <li>Try variations: "Senior Software Engineer", "Staff Engineer"</li>
                <li>Enable "Include Similar Titles" to auto-expand with related roles</li>
                <li>Use the AI Suggestions button for related titles</li>
            </ul>`,
        seniority: `<strong>Seniority Level Tips:</strong>
            <ul style="margin: 8px 0 0 16px; line-height: 1.6;">
                <li>Select multiple levels to broaden your search (e.g., Senior + Staff)</li>
                <li><strong>Entry/Junior:</strong> 0-2 years experience, new grads</li>
                <li><strong>Mid-Level:</strong> 2-5 years experience</li>
                <li><strong>Senior:</strong> 5-8 years experience, independent contributor</li>
                <li><strong>Staff:</strong> 8+ years, technical leadership</li>
                <li><strong>Principal:</strong> 10+ years, domain expertise</li>
                <li><strong>Director+:</strong> Leadership and management roles</li>
            </ul>`
    };
    const text = helpTexts[field] || 'Enter the relevant information for better search results.';
    const existingTooltip = document.querySelector('.field-help-tooltip');
    if (existingTooltip) existingTooltip.remove();

    const tooltip = document.createElement('div');
    tooltip.className = 'field-help-tooltip';
    tooltip.innerHTML = `<div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;"><span style="font-size: 16px;">💡</span><button onclick="this.parentElement.parentElement.remove()" style="background: none; border: none; cursor: pointer; font-size: 18px; color: var(--text-secondary);">×</button></div>${text}`;
    tooltip.style.cssText = `position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px 20px; max-width: 360px; box-shadow: 0 10px 40px rgba(0,0,0,0.2); z-index: 1001; font-size: 13px; color: var(--text-primary); line-height: 1.5;`;
    document.body.appendChild(tooltip);
    setTimeout(() => { if (tooltip.parentElement) tooltip.remove(); }, 10000);
}

// ── AI company chip helpers ──────────────────────────────────────

export function addSingleAiCompany(btn) {
    const chip = btn.closest('[data-company]');
    if (!chip) return;
    const name = chip.getAttribute('data-company').replace(/&quot;/g, '"');
    if (!state.selectedCompanies.includes(name)) {
        state.selectedCompanies.push(name);
        updateSelectedCompaniesDisplay();
    }
}

export function addAllAiCompanies() {
    state.aiSuggestedCompanies.forEach(c => {
        if (!state.selectedCompanies.includes(c)) state.selectedCompanies.push(c);
    });
    updateSelectedCompaniesDisplay();
}

export function addSingleTechStackCompany(btn) {
    const chip = btn.closest('[data-company]');
    if (!chip) return;
    const name = chip.getAttribute('data-company').replace(/&quot;/g, '"');
    if (!state.selectedCompanies.includes(name)) {
        state.selectedCompanies.push(name);
        updateSelectedCompaniesDisplay();
        focusTargetCompaniesSection();
        showToast('Added to Target Companies');
    }
}

export function addAllTechStackCompanies() {
    let added = 0;
    state.techStackSuggestedCompanies.forEach(c => {
        const name = typeof c === 'string' ? c : c.name;
        if (!state.selectedCompanies.includes(name)) {
            state.selectedCompanies.push(name);
            added++;
        }
    });
    updateSelectedCompaniesDisplay();
    if (added > 0) {
        focusTargetCompaniesSection();
        showToast(added === 1 ? 'Added to Target Companies' : added + ' companies added to Target Companies');
    }
}
