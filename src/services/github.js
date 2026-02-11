// GitHub service — issue creation via stored PAT

const REPO_OWNER = 'tbarnesShop';
const REPO_NAME = 'TA-AI-Sourcing-Tool';
const CONFIG_KEY = 'github_pat';

const q = () => typeof quick !== 'undefined' && quick.db ? quick : null;

let configCollection = null;

function getConfigCollection() {
  if (configCollection) return configCollection;
  const qk = q();
  if (!qk) return null;
  configCollection = qk.db.collection('config');
  return configCollection;
}

// ── Token Management ──

export async function getGitHubToken() {
  const col = getConfigCollection();
  if (!col) return null;
  try {
    const docs = await col.where({ key: CONFIG_KEY }).find();
    if (docs.length > 0) return docs[0].value;
    return null;
  } catch (e) {
    console.error('Failed to retrieve GitHub token:', e);
    return null;
  }
}

export async function saveGitHubToken(token) {
  const col = getConfigCollection();
  if (!col) throw new Error('Database not available');

  // Check if token already exists
  const existing = await col.where({ key: CONFIG_KEY }).find();
  if (existing.length > 0) {
    await col.update(existing[0].id, { value: token });
  } else {
    await col.create({ key: CONFIG_KEY, value: token });
  }
}

export async function validateToken(token) {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github+json',
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ── Issue Creation ──

export async function createGitHubIssue({ title, body, labels = [] }) {
  const token = await getGitHubToken();
  if (!token) throw new Error('GitHub token not configured');

  const res = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/issues`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title, body, labels }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub API error: ${res.status}`);
  }

  return await res.json();
}

export function buildIssueBody({ type, description, reporter }) {
  const typeEmoji = type === 'bug' ? '🐛' : '✨';
  const typeLabel = type === 'bug' ? 'Bug Report' : 'Feature Request';

  return [
    `## ${typeEmoji} ${typeLabel}`,
    '',
    description,
    '',
    '---',
    `**Reported by:** ${reporter}`,
    `**Source:** Talent Scout (hd-tb1.quick.shopify.io)`,
    `**Date:** ${new Date().toISOString().split('T')[0]}`,
  ].join('\n');
}

export { REPO_OWNER, REPO_NAME };
