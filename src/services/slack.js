// Slack notification service

const qk = () => typeof quick !== 'undefined' && quick.slack ? quick.slack : null;

export async function sendMessage(target, text, opts = {}) {
  const s = qk();
  if (!s) throw new Error('Slack requires Quick platform');
  return s.sendMessage(target, text, opts);
}

export async function sendPipelineSummary(target, searches) {
  const s = qk();
  if (!s) throw new Error('Slack requires Quick platform');
  if (!searches.length) throw new Error('No searches to send');
  return s.sendTable(
    target,
    `Talent Scout Pipeline — ${searches.length} saved searches`,
    ['Role', 'Platform', 'Saved By'],
    searches.slice(0, 15).map(s => [s.title || 'Untitled', s.platform || 'linkedin', s.savedBy || 'anonymous']),
  );
}

export async function sendCandidateAlert(target, candidate, pipeline) {
  const s = qk();
  if (!s) throw new Error('Slack requires Quick platform');
  return s.sendMessage(target, `Candidate update`, {
    blocks: [{
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Candidate Update*\n*${candidate.name}* moved to *${candidate.stage}*${pipeline ? ` in _${pipeline.name}_` : ''}\n${candidate.linkedin ? `<${candidate.linkedin}|View Profile>` : ''}`,
      },
    }],
  });
}

export async function sendDailyDigest(target, stats) {
  const s = qk();
  if (!s) throw new Error('Slack requires Quick platform');
  return s.sendMessage(target, 'Daily Pipeline Digest', {
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: 'Talent Scout Daily Digest' } },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Searches:* ${stats.searches} | *Candidates:* ${stats.candidates} | *Pipelines:* ${stats.pipelines} | *Resumes:* ${stats.resumes}`,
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
