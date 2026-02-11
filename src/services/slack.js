// Slack notification service

const qk = () => typeof quick !== 'undefined' && quick.slack ? quick.slack : null;

export async function sendMessage(target, text, opts = {}) {
  const s = qk();
  if (!s) throw new Error('Slack requires Quick platform');
  return s.sendMessage(target, text, opts);
}

export async function sendSearchSummary(target, searches) {
  const s = qk();
  if (!s) throw new Error('Slack requires Quick platform');
  if (!searches.length) throw new Error('No searches to send');
  return s.sendTable(
    target,
    `Talent Scout — ${searches.length} saved searches`,
    ['Role', 'Platform', 'Saved By'],
    searches.slice(0, 15).map(s => [s.title || 'Untitled', s.platform || 'linkedin', s.savedBy || 'anonymous']),
  );
}

export async function sendDailyDigest(target, stats) {
  const s = qk();
  if (!s) throw new Error('Slack requires Quick platform');
  return s.sendMessage(target, 'Talent Scout Daily Digest', {
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: 'Talent Scout Daily Digest' } },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Searches:* ${stats.searches} | *Resumes:* ${stats.resumes}`,
        },
      },
    ],
  });
}

export async function sendAlert(target, message, level = 'info') {
  const s = qk();
  if (!s) throw new Error('Slack requires Quick platform');
  return s.sendAlert(target, message, level);
}
