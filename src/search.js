// search.js — Boolean query building for all platforms

import { state } from './state.js';
import {
    seniorityPrefixes, candidateSignals, jobTitleSynonyms,
    diversityTerms, countryCodes, platformSites
} from './platforms.js';

// ── Diversity & signal term helpers ──────────────────────────────

export function getSelectedDiversityTerms() {
    const selected = [];
    document.querySelectorAll('.diversity-checkbox:checked').forEach(checkbox => {
        const terms = diversityTerms[checkbox.value];
        if (terms) selected.push(...terms);
    });
    return selected;
}

export function getSelectedSignalTerms() {
    const terms = [];
    state.selectedSignals.forEach(signal => {
        if (candidateSignals[signal]) {
            terms.push(...candidateSignals[signal]);
        }
    });
    return terms;
}

// ── GitHub native search builder ─────────────────────────────────

export function buildGitHubQuery(jobTitle, location, skills, includeKeywords, excludeKeywords) {
    let queryParts = [];
    queryParts.push('type:user');

    const githubHireable = document.getElementById('githubHireable')?.checked;
    if (githubHireable) queryParts.push('is:hireable');

    if (skills) {
        skills.split(',').map(s => s.trim()).filter(s => s).forEach(skill => {
            queryParts.push(`language:${skill.replace(/\s+/g, '-')}`);
        });
    }

    if (location) queryParts.push(`location:"${location}"`);

    const countrySelect = document.getElementById('country');
    const selectedCountries = Array.from(countrySelect.selectedOptions).map(opt => opt.value);
    if (selectedCountries.length > 0 && !location) {
        const countryNames = selectedCountries.filter(c => countryCodes[c]).map(c => countryCodes[c]);
        if (countryNames.length >= 1) queryParts.push(`location:"${countryNames[0]}"`);
    }

    if (jobTitle) queryParts.push(`"${jobTitle}"`);

    if (includeKeywords) {
        includeKeywords.split(',').map(k => k.trim()).filter(k => k).forEach(kw => {
            queryParts.push(`"${kw}"`);
        });
    }

    const githubActiveContributor = document.getElementById('githubActiveContributor')?.checked;
    if (githubActiveContributor) {
        queryParts.push('repos:>10');
        queryParts.push('followers:>5');
    }

    if (state.selectedCompanies.length > 0) {
        queryParts.push(`"${state.selectedCompanies[0]}"`);
    }

    return queryParts.join(' ');
}

// ── Platform helpers ─────────────────────────────────────────────

export function usesNativeSearch(platform) {
    return platform === 'github';
}

export function getNativeSearchUrl(platform, query) {
    if (platform === 'github') {
        return `https://github.com/search?q=${encodeURIComponent(query)}&type=users`;
    }
    return null;
}

// ── Main query builder ───────────────────────────────────────────

export function buildQuery(platform) {
    const jobTitle = document.getElementById('jobTitle').value.trim();
    const location = document.getElementById('location').value.trim();
    const includeKeywords = document.getElementById('includeKeywords').value.trim();
    const excludeKeywords = document.getElementById('excludeKeywords').value.trim();
    const skills = document.getElementById('skills').value.trim();

    if (platform === 'github') {
        return buildGitHubQuery(jobTitle, location, skills, includeKeywords, excludeKeywords);
    }

    let query = platformSites[platform] || platformSites['linkedin'];

    if (jobTitle) {
        let titles = [];
        const baseTitle = jobTitle;

        if (state.selectedSeniorityLevels.length > 0) {
            state.selectedSeniorityLevels.forEach(level => {
                const prefixes = seniorityPrefixes[level] || [];
                if (level === 'mid') titles.push(`"${baseTitle}"`);
                prefixes.forEach(prefix => {
                    if (prefix.endsWith(' ')) titles.push(`"${prefix}${baseTitle}"`);
                    else if (prefix.startsWith(' ')) titles.push(`"${baseTitle}${prefix}"`);
                    else titles.push(`"${prefix} ${baseTitle}"`);
                });
            });
        } else {
            titles.push(`"${baseTitle}"`);
        }

        if (document.getElementById('includeSimilar').checked) {
            const lowerTitle = jobTitle.toLowerCase();
            let foundMatch = false;

            for (const [key, synonyms] of Object.entries(jobTitleSynonyms)) {
                const keyMatches = lowerTitle.includes(key) || key.includes(lowerTitle);
                const synonymMatches = synonyms.some(s =>
                    lowerTitle.includes(s.toLowerCase()) || s.toLowerCase().includes(lowerTitle)
                );

                if (keyMatches || synonymMatches) {
                    if (!titles.includes(`"${key}"`)) titles.push(`"${key}"`);
                    synonyms.forEach(syn => {
                        if (!titles.includes(`"${syn}"`)) titles.push(`"${syn}"`);
                    });
                    foundMatch = true;
                    break;
                }
            }

            if (!foundMatch && jobTitle.length > 3 && state.selectedSeniorityLevels.length === 0) {
                [`Senior ${jobTitle}`, `Staff ${jobTitle}`, `Lead ${jobTitle}`].forEach(v => {
                    if (!titles.includes(`"${v}"`)) titles.push(`"${v}"`);
                });
            }
        }

        state.selectedSimilarTitles.forEach(title => {
            if (!titles.includes(`"${title}"`)) titles.push(`"${title}"`);
        });

        titles = [...new Set(titles)];
        query += ' (' + titles.join(' OR ') + ')';
    }

    if (location) query += ` "${location}"`;

    const countrySelect = document.getElementById('country');
    const selectedOptions = Array.from(countrySelect.selectedOptions).map(opt => opt.value);
    if (selectedOptions.length > 0) {
        const countryTerms = selectedOptions.filter(c => countryCodes[c]).map(c => `"${countryCodes[c]}"`);
        if (countryTerms.length === 1) query += ` ${countryTerms[0]}`;
        else if (countryTerms.length > 1) query += ` (${countryTerms.join(' OR ')})`;
    }

    if (platform === 'linkedin') {
        const currentEmployer = document.getElementById('currentEmployer').value.trim();
        if (currentEmployer) {
            const employers = currentEmployer.split(',').map(e => `"${e.trim()}"`).join(' OR ');
            query += ` (${employers})`;
        }
        const education = document.getElementById('education').value.trim();
        if (education === 'bachelor') query += ` ("Bachelor" OR "B.S." OR "B.A." OR "BEng" OR "undergraduate degree")`;
        if (education === 'master') query += ` ("Master" OR "M.S." OR "M.A." OR "MBA" OR "graduate degree")`;
        if (education === 'phd') query += ` ("PhD" OR "Ph.D." OR "doctorate")`;
    }

    if (state.selectedCompanies.length > 0) {
        const companyQuery = state.selectedCompanies.map(c => `"${c}"`).join(' OR ');
        query += ` (${companyQuery})`;
    }

    if (includeKeywords) {
        const keywords = includeKeywords.split(',').map(k => `"${k.trim()}"`).join(' ');
        query += ` ${keywords}`;
    }

    const signalTerms = getSelectedSignalTerms();
    if (signalTerms.length > 0) {
        query += ` (${signalTerms.join(' OR ')})`;
    }

    const diversitySelected = getSelectedDiversityTerms();
    if (diversitySelected.length > 0) {
        const diversityQuery = diversitySelected.map(t => `"${t}"`).join(' OR ');
        query += ` (${diversityQuery})`;
    }

    if (excludeKeywords) {
        const exclusions = excludeKeywords.split(',').map(k => `-"${k.trim()}"`).join(' ');
        query += ` ${exclusions}`;
    }

    return query;
}
