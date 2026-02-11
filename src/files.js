// files.js — File storage via quick.fs for resume uploads

import { state } from './state.js';
import { showToast } from './ui.js';

export class FileManager {
    constructor() {
        this.resumesDB = null;
    }

    async init() {
        try {
            if (typeof quick !== 'undefined' && quick.db) {
                this.resumesDB = quick.db.collection('resumes');
            }
        } catch (err) {
            console.error('FileManager init error:', err);
        }
    }

    /**
     * Upload a resume file via quick.fs and store metadata in the database.
     * @param {File} file - The file to upload
     * @param {object} analysisData - Optional analysis data to store alongside
     * @param {function} onProgress - Progress callback
     * @returns {object|null} The stored resume record
     */
    async uploadResume(file, analysisData, onProgress) {
        try {
            if (typeof quick === 'undefined' || !quick.fs) {
                throw new Error('File storage requires Quick platform.');
            }

            const result = await quick.fs.uploadFile(file, {
                onProgress: (progress) => {
                    if (onProgress) onProgress(progress);
                }
            });

            const fileInfo = result.files[0];
            const resumeRecord = {
                fileName: file.name,
                fileUrl: fileInfo.fullUrl || fileInfo.url,
                fileSize: fileInfo.size,
                mimeType: fileInfo.mimeType,
                uploadedBy: (state.user && state.user.name) || 'anonymous',
                analysis: analysisData || null,
                uploadedAt: new Date().toISOString()
            };

            // Store in database if available
            if (this.resumesDB) {
                const doc = await this.resumesDB.create(resumeRecord);
                resumeRecord.id = doc.id;
            }

            return resumeRecord;
        } catch (err) {
            console.error('Resume upload error:', err);
            throw err;
        }
    }

    /**
     * Get all stored resumes from the database.
     */
    async getResumes() {
        if (!this.resumesDB) return [];
        try {
            const results = await this.resumesDB.find();
            return results.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        } catch (err) {
            console.error('Get resumes error:', err);
            return [];
        }
    }

    /**
     * Delete a resume record (and its file reference).
     */
    async deleteResume(id) {
        if (!this.resumesDB) return;
        try {
            await this.resumesDB.delete(id);
        } catch (err) {
            console.error('Delete resume error:', err);
            throw err;
        }
    }

    /**
     * Render the resume library into a container.
     */
    async renderResumeLibrary() {
        const container = document.getElementById('resumeLibraryList');
        if (!container) return;

        const resumes = await this.getResumes();

        if (resumes.length === 0) {
            container.innerHTML = '<p style="color: var(--text-secondary); font-size: 13px;">No resumes uploaded yet. Upload a PDF above to build your library.</p>';
            return;
        }

        container.innerHTML = resumes.map(r => {
            const name = r.fileName || 'Unknown file';
            const date = r.created_at ? new Date(r.created_at).toLocaleDateString() : '';
            const analysis = r.analysis;
            const titleLine = analysis && analysis.jobTitle ? `<span style="font-weight: 500;">${analysis.jobTitle}</span> — ` : '';
            return `<div class="resume-item" style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--border);">
                <div style="display: flex; flex-direction: column; gap: 2px;">
                    <span style="font-size: 13px;">${titleLine}${name}</span>
                    <span style="font-size: 11px; color: var(--text-secondary);">Uploaded by ${r.uploadedBy || 'anonymous'} on ${date}</span>
                </div>
                <div style="display: flex; gap: 6px;">
                    <a href="${r.fileUrl}" target="_blank" class="btn btn-secondary btn-small" style="font-size: 11px; padding: 4px 8px;">View</a>
                    <button class="btn btn-secondary btn-small" style="font-size: 11px; padding: 4px 8px;" onclick="deleteResume('${r.id}')">Delete</button>
                </div>
            </div>`;
        }).join('');
    }
}
