// database.js — Quick DB abstraction for all collections

import { state } from './state.js';

// ── Collection handles ───────────────────────────────────────────
let activityDB = null;

// ── Initialization ───────────────────────────────────────────────

export async function initDatabase(callbacks) {
    try {
        if (typeof quick !== 'undefined' && quick.db) {
            state.searchesDB = quick.db.collection('saved_searches');
            activityDB = quick.db.collection('activity_log');
            await loadSavedSearches(callbacks);

            // Log app open
            logActivity('app_open', 'User opened Talent Sourcing Hub');
        } else {
            state.savedSearches = JSON.parse(localStorage.getItem('talentScoutSearches') || '[]');
            if (callbacks) {
                callbacks.renderSavedSearches();
                callbacks.updateStats();
            }
        }
    } catch (error) {
        console.error('Database init error:', error);
        state.savedSearches = JSON.parse(localStorage.getItem('talentScoutSearches') || '[]');
        if (callbacks) {
            callbacks.renderSavedSearches();
            callbacks.updateStats();
        }
    }
}

// ── Saved Searches ───────────────────────────────────────────────

export async function loadSavedSearches(callbacks) {
    try {
        if (state.searchesDB) {
            const results = await state.searchesDB.find();
            state.savedSearches = results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            if (callbacks) callbacks.renderSavedSearches();
        }
        if (callbacks) callbacks.updateStats();
    } catch (error) {
        console.error('Load searches error:', error);
        if (callbacks) callbacks.updateStats();
    }
}

export async function saveSearch(callbacks) {
    if (!state.currentQuery) return;
    const searchData = {
        platform: state.currentPlatform,
        title: document.getElementById('jobTitle').value.trim() || 'Untitled Search',
        query: state.currentQuery,
        savedBy: (state.user && state.user.name) || 'anonymous',
        formData: {
            jobTitle: document.getElementById('jobTitle').value.trim(),
            location: document.getElementById('location').value.trim(),
            selectedCountries: Array.from(document.getElementById('country').selectedOptions).map(opt => opt.value),
            currentEmployer: document.getElementById('currentEmployer').value.trim(),
            education: document.getElementById('education').value.trim(),
            skills: document.getElementById('skills').value.trim(),
            tags: document.getElementById('tags').value.trim(),
            bio: document.getElementById('bio').value.trim(),
            includeKeywords: document.getElementById('includeKeywords').value.trim(),
            excludeKeywords: document.getElementById('excludeKeywords').value.trim(),
            includeSimilar: document.getElementById('includeSimilar').checked,
            selectedCompanies: [...state.selectedCompanies],
            selectedSimilarTitles: [...state.selectedSimilarTitles],
            selectedSeniorityLevels: [...state.selectedSeniorityLevels],
            selectedSignals: [...state.selectedSignals],
            githubHireable: document.getElementById('githubHireable')?.checked,
            githubActiveContributor: document.getElementById('githubActiveContributor')?.checked,
            githubHasWebsite: document.getElementById('githubHasWebsite')?.checked
        }
    };

    try {
        if (state.searchesDB) {
            if (typeof quick !== 'undefined' && quick.id && quick.id.fullName) {
                searchData.savedBy = quick.id.fullName;
            }
            await state.searchesDB.create(searchData);
            await loadSavedSearches(callbacks);
            logActivity('save_search', `Saved search: ${searchData.title}`);
        } else {
            state.savedSearches.unshift({ id: Date.now(), ...searchData, timestamp: new Date().toISOString() });
            if (state.savedSearches.length > 20) state.savedSearches = state.savedSearches.slice(0, 20);
            localStorage.setItem('talentScoutSearches', JSON.stringify(state.savedSearches));
            if (callbacks) callbacks.renderSavedSearches();
        }
        if (callbacks) callbacks.updateStats();
    } catch (error) {
        console.error('Save search error:', error);
        alert('Failed to save search. Please try again.');
    }
}

export async function deleteSavedSearch(id, callbacks) {
    if (!confirm('Delete this saved search?')) return;

    try {
        if (state.searchesDB) {
            await state.searchesDB.delete(id);
            await loadSavedSearches(callbacks);
            logActivity('delete_search', `Deleted search ID: ${id}`);
        } else {
            state.savedSearches = state.savedSearches.filter(s => s.id !== id && s.id !== parseInt(id));
            localStorage.setItem('talentScoutSearches', JSON.stringify(state.savedSearches));
            if (callbacks) callbacks.renderSavedSearches();
        }
        if (callbacks) callbacks.updateStats();
    } catch (error) {
        console.error('Delete search error:', error);
        alert('Failed to delete search. Please try again.');
    }
}

// ── Activity Log ─────────────────────────────────────────────────

export async function logActivity(action, description) {
    if (!activityDB) return;
    try {
        await activityDB.create({
            action,
            description,
            user: (state.user && state.user.name) || 'anonymous',
            timestamp: new Date().toISOString()
        });
    } catch (err) {
        // Silent fail — activity logging should never block the user
        console.debug('Activity log error:', err);
    }
}

export async function getActivityLog(limit = 50) {
    if (!activityDB) return [];
    try {
        const results = await activityDB.limit(limit).find();
        return results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } catch (err) {
        console.error('Get activity error:', err);
        return [];
    }
}

// ── Real-time stats ──────────────────────────────────────────────

export async function getDashboardStats() {
    const stats = {
        searches: state.savedSearches.length,
    };
    return stats;
}
