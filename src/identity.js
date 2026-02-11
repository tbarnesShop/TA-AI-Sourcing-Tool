// identity.js — User identity via quick.id

import { state } from './state.js';

export class UserIdentity {
    constructor() {
        this.email = null;
        this.name = null;
        this.firstName = null;
        this.slackId = null;
        this.slackHandle = null;
        this.slackImageUrl = null;
        this.title = null;
        this.github = null;
    }

    async init() {
        try {
            if (typeof quick === 'undefined' || !quick.id) {
                console.log('quick.id not available — running outside Quick');
                return;
            }
            const user = await quick.id.waitForUser();
            this.email = user.email;
            this.name = user.fullName;
            this.firstName = user.firstName;
            this.slackId = user.slackId;
            this.slackHandle = user.slackHandle;
            this.slackImageUrl = user.slackImageUrl;
            this.title = user.title;
            this.github = user.github;

            // Store in centralized state
            state.user = {
                email: this.email,
                name: this.name,
                firstName: this.firstName,
                slackId: this.slackId,
                slackHandle: this.slackHandle,
                slackImageUrl: this.slackImageUrl,
                title: this.title,
                github: this.github
            };

            this.updateHeaderUI();
        } catch (err) {
            console.error('Identity init error:', err);
        }
    }

    updateHeaderUI() {
        const container = document.getElementById('userIdentity');
        if (!container) return;

        if (this.name) {
            const avatarHtml = this.slackImageUrl
                ? `<img src="${this.slackImageUrl}" alt="${this.name}" class="user-avatar" />`
                : `<div class="user-avatar user-avatar-fallback">${this.firstName ? this.firstName[0] : '?'}</div>`;

            container.innerHTML = `
                ${avatarHtml}
                <div class="user-info">
                    <span class="user-name">${this.name}</span>
                    <span class="user-title">${this.title || this.email || ''}</span>
                </div>
            `;
            container.classList.remove('hidden');
        }
    }
}
