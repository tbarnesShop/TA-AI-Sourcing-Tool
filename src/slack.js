// slack.js — Slack notifications via quick.slack

import { state } from './state.js';
import { showToast } from './ui.js';

export class SlackNotifier {
    /**
     * Send a match notification to Slack.
     * @param {string} slackTarget - Slack user ID (W...) or channel ID (C...)
     * @param {object} search - The saved search object
     */
    async notifyMatch(slackTarget, search) {
        if (!slackTarget) { alert('Please enter a Slack user or channel ID.'); return; }
        try {
            if (typeof quick === 'undefined' || !quick.slack) {
                throw new Error('Slack integration requires Quick platform.');
            }
            const user = state.user;
            const fromLine = user ? `Sent by ${user.name}` : 'Sent from Talent Sourcing Hub';

            await quick.slack.sendMessage(slackTarget, `New saved search: ${search.title}`, {
                blocks: [
                    {
                        type: 'section',
                        text: {
                            type: 'mrkdwn',
                            text: `*New Saved Search* — _${search.title}_\n*Platform:* ${search.platform}\n*Query:* \`${search.query.slice(0, 200)}${search.query.length > 200 ? '...' : ''}\`\n${fromLine}`
                        }
                    }
                ]
            });
            showToast('Sent to Slack!');
        } catch (err) {
            console.error('Slack notify error:', err);
            alert('Failed to send Slack notification: ' + err.message);
        }
    }

    /**
     * Send a search summary table to a Slack channel.
     * @param {string} slackTarget - Slack user or channel ID
     */
    async sendSearchSummary(slackTarget) {
        if (!slackTarget) { alert('Please enter a Slack user or channel ID.'); return; }
        try {
            if (typeof quick === 'undefined' || !quick.slack) {
                throw new Error('Slack integration requires Quick platform.');
            }
            const searches = state.savedSearches;
            if (searches.length === 0) {
                alert('No saved searches to send.');
                return;
            }

            const headers = ['Role', 'Platform', 'Saved By'];
            const rows = searches.slice(0, 15).map(s => [
                s.title || 'Untitled',
                s.platform || 'linkedin',
                s.savedBy || 'anonymous'
            ]);

            await quick.slack.sendTable(
                slackTarget,
                `Talent Scout — ${searches.length} saved searches`,
                headers,
                rows
            );
            showToast('Search summary sent to Slack!');
        } catch (err) {
            console.error('Slack summary error:', err);
            alert('Failed to send search summary: ' + err.message);
        }
    }

    /**
     * Send an alert message to Slack.
     * @param {string} slackTarget - Slack user or channel ID
     * @param {string} message - Alert message
     */
    async sendAlert(slackTarget, message) {
        try {
            if (typeof quick === 'undefined' || !quick.slack) {
                throw new Error('Slack integration requires Quick platform.');
            }
            await quick.slack.sendAlert(slackTarget, message, 'info');
            showToast('Alert sent to Slack!');
        } catch (err) {
            console.error('Slack alert error:', err);
            alert('Failed to send alert: ' + err.message);
        }
    }
}
