// Pure functions for building boolean search queries (no DOM access)

import {
  seniorityPrefixes, candidateSignals, jobTitleSynonyms,
  diversityTerms, countryCodes, platformConfig,
} from './platforms';

export function buildQuery(platform, formData, selections) {
  const { jobTitle, location, includeKeywords, excludeKeywords, skills, currentEmployer, education, includeSimilar, selectedCountries } = formData;
  const { selectedCompanies, selectedSeniorityLevels, selectedSimilarTitles, selectedSignals, selectedDiversityKeys } = selections;

  if (platform === 'github') {
    return buildGitHubQuery(formData, selections);
  }

  const cfg = platformConfig[platform] || platformConfig.linkedin;
  let query = cfg.site;

  // Titles
  if (jobTitle) {
    let titles = [];
    if (selectedSeniorityLevels.length > 0) {
      selectedSeniorityLevels.forEach(level => {
        const prefixes = seniorityPrefixes[level] || [];
        if (level === 'mid') titles.push(`"${jobTitle}"`);
        prefixes.forEach(p => {
          if (p.endsWith(' ')) titles.push(`"${p}${jobTitle}"`);
          else if (p.startsWith(' ')) titles.push(`"${jobTitle}${p}"`);
          else titles.push(`"${p} ${jobTitle}"`);
        });
      });
    } else {
      titles.push(`"${jobTitle}"`);
    }

    if (includeSimilar) {
      const lower = jobTitle.toLowerCase();
      let found = false;
      for (const [key, syns] of Object.entries(jobTitleSynonyms)) {
        if (lower.includes(key) || key.includes(lower) || syns.some(s => lower.includes(s.toLowerCase()) || s.toLowerCase().includes(lower))) {
          if (!titles.includes(`"${key}"`)) titles.push(`"${key}"`);
          syns.forEach(s => { if (!titles.includes(`"${s}"`)) titles.push(`"${s}"`); });
          found = true;
          break;
        }
      }
      if (!found && jobTitle.length > 3 && selectedSeniorityLevels.length === 0) {
        [`Senior ${jobTitle}`, `Staff ${jobTitle}`, `Lead ${jobTitle}`].forEach(v => {
          if (!titles.includes(`"${v}"`)) titles.push(`"${v}"`);
        });
      }
    }

    selectedSimilarTitles.forEach(t => { if (!titles.includes(`"${t}"`)) titles.push(`"${t}"`); });
    titles = [...new Set(titles)];
    query += ' (' + titles.join(' OR ') + ')';
  }

  if (location) query += ` "${location}"`;

  if (selectedCountries?.length > 0) {
    const terms = selectedCountries.filter(c => countryCodes[c]).map(c => `"${countryCodes[c]}"`);
    if (terms.length === 1) query += ` ${terms[0]}`;
    else if (terms.length > 1) query += ` (${terms.join(' OR ')})`;
  }

  if (platform === 'linkedin') {
    if (currentEmployer) {
      const emps = currentEmployer.split(',').map(e => `"${e.trim()}"`).join(' OR ');
      query += ` (${emps})`;
    }
    if (education === 'bachelor') query += ` ("Bachelor" OR "B.S." OR "B.A." OR "BEng")`;
    if (education === 'master') query += ` ("Master" OR "M.S." OR "M.A." OR "MBA")`;
    if (education === 'phd') query += ` ("PhD" OR "Ph.D." OR "doctorate")`;
  }

  if (selectedCompanies.length > 0) {
    query += ` (${selectedCompanies.map(c => `"${c}"`).join(' OR ')})`;
  }

  if (includeKeywords) {
    query += ` ${includeKeywords.split(',').map(k => `"${k.trim()}"`).join(' ')}`;
  }

  // Signals
  const sigTerms = [];
  selectedSignals.forEach(sig => {
    if (candidateSignals[sig]) sigTerms.push(...candidateSignals[sig]);
  });
  if (sigTerms.length > 0) query += ` (${sigTerms.join(' OR ')})`;

  // Diversity
  if (selectedDiversityKeys?.length > 0) {
    const dTerms = [];
    selectedDiversityKeys.forEach(k => {
      if (diversityTerms[k]) dTerms.push(...diversityTerms[k].terms.map(t => `"${t}"`));
    });
    if (dTerms.length > 0) query += ` (${dTerms.join(' OR ')})`;
  }

  if (excludeKeywords) {
    query += ` ${excludeKeywords.split(',').map(k => `-"${k.trim()}"`).join(' ')}`;
  }

  return query;
}

function buildGitHubQuery(formData, selections) {
  const { jobTitle, location, skills, includeKeywords, githubHireable, githubActiveContributor, selectedCountries } = formData;
  const { selectedCompanies } = selections;
  const parts = ['type:user'];

  if (githubHireable) parts.push('is:hireable');
  if (skills) skills.split(',').map(s => s.trim()).filter(Boolean).forEach(s => parts.push(`language:${s.replace(/\s+/g, '-')}`));
  if (location) parts.push(`location:"${location}"`);
  else if (selectedCountries?.length) {
    const name = countryCodes[selectedCountries[0]];
    if (name) parts.push(`location:"${name}"`);
  }
  if (jobTitle) parts.push(`"${jobTitle}"`);
  if (includeKeywords) includeKeywords.split(',').map(k => k.trim()).filter(Boolean).forEach(k => parts.push(`"${k}"`));
  if (githubActiveContributor) { parts.push('repos:>10'); parts.push('followers:>5'); }
  if (selectedCompanies.length > 0) parts.push(`"${selectedCompanies[0]}"`);

  return parts.join(' ');
}

export function getSearchUrl(platform, query) {
  if (platform === 'github') return `https://github.com/search?q=${encodeURIComponent(query)}&type=users`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

export function getTitleSuggestions(jobTitle) {
  const lower = jobTitle.toLowerCase();
  for (const [key, syns] of Object.entries(jobTitleSynonyms)) {
    if (lower.includes(key) || syns.some(s => lower.includes(s))) {
      return [...new Set([...syns, key])].filter(s => s.toLowerCase() !== lower);
    }
  }
  if (lower.includes('engineer')) return ['software engineer', 'senior engineer', 'staff engineer', 'principal engineer'];
  if (lower.includes('developer')) return ['software developer', 'web developer', 'full stack developer', 'senior developer'];
  if (lower.includes('manager')) return ['engineering manager', 'product manager', 'project manager', 'technical program manager'];
  if (lower.includes('design')) return ['product designer', 'ux designer', 'ui designer', 'visual designer'];
  if (lower.includes('data')) return ['data scientist', 'data analyst', 'data engineer', 'analytics engineer'];
  return ['senior ' + jobTitle, 'lead ' + jobTitle, 'staff ' + jobTitle, 'principal ' + jobTitle];
}
