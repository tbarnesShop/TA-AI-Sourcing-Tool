// Quick DB service — all database operations

const q = () => typeof quick !== 'undefined' && quick.db ? quick : null;

let collections = {};

export function initCollections() {
  const qk = q();
  if (!qk) return;
  collections = {
    searches: qk.db.collection('saved_searches'),
    activity: qk.db.collection('activity_log'),
    resumes: qk.db.collection('resumes'),
    warRooms: qk.db.collection('war_rooms'),
    sourcingRuns: qk.db.collection('sourcing_runs'),
  };
}

// ── Activity ──
export async function logActivity(action, description, metadata = {}) {
  if (!collections.activity) return;
  try {
    const userName = typeof quick !== 'undefined' && quick.id ? quick.id.fullName : 'anonymous';
    await collections.activity.create({ action, description, user: userName, metadata, timestamp: new Date().toISOString() });
  } catch (e) { console.debug('Activity log error:', e); }
}

export async function getActivityLog(limit = 50) {
  if (!collections.activity) return [];
  try {
    const r = await collections.activity.limit(limit).find();
    return r.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  } catch (e) { console.error(e); return []; }
}

// ── Saved Searches ──
export async function getSavedSearches() {
  if (!collections.searches) {
    return JSON.parse(localStorage.getItem('talentScoutSearches') || '[]');
  }
  try {
    const r = await collections.searches.find();
    return r.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  } catch (e) { console.error(e); return []; }
}

export async function createSavedSearch(data) {
  if (!collections.searches) {
    const list = JSON.parse(localStorage.getItem('talentScoutSearches') || '[]');
    const item = { id: Date.now(), ...data, timestamp: new Date().toISOString() };
    list.unshift(item);
    localStorage.setItem('talentScoutSearches', JSON.stringify(list.slice(0, 50)));
    return item;
  }
  const doc = await collections.searches.create(data);
  logActivity('save_search', `Saved: ${data.title}`);
  return doc;
}

export async function deleteSavedSearch(id) {
  if (!collections.searches) {
    const list = JSON.parse(localStorage.getItem('talentScoutSearches') || '[]');
    localStorage.setItem('talentScoutSearches', JSON.stringify(list.filter(s => s.id !== id)));
    return;
  }
  await collections.searches.delete(id);
  logActivity('delete_search', `Deleted search ${id}`);
}

// ── Resumes ──
export async function getResumes() {
  if (!collections.resumes) return [];
  try {
    const r = await collections.resumes.find();
    return r.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  } catch (e) { console.error(e); return []; }
}

export async function createResume(data) {
  if (!collections.resumes) return null;
  return await collections.resumes.create(data);
}

export async function deleteResume(id) {
  if (!collections.resumes) return;
  await collections.resumes.delete(id);
}

// ── War Rooms ──
export async function getWarRooms() {
  if (!collections.warRooms) return [];
  try { return await collections.warRooms.find(); } catch (e) { return []; }
}

export async function createWarRoom(data) {
  if (!collections.warRooms) return null;
  return await collections.warRooms.create(data);
}

// ── Stats ──
export async function getDashboardStats() {
  const stats = { searches: 0, resumes: 0 };
  try {
    stats.searches = (await getSavedSearches()).length;
    if (collections.resumes) stats.resumes = (await collections.resumes.find()).length;
  } catch (e) { console.debug(e); }
  return stats;
}
