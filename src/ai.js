// ai.js — AI-powered features using OpenAI streaming client + MCP Agent

import OpenAI from 'https://cdn.jsdelivr.net/npm/openai/+esm';
import { Agent, run, setDefaultOpenAIClient } from 'https://cdn.jsdelivr.net/npm/@openai/agents/+esm';
import { state } from './state.js';
import { jobTitleSynonyms } from './platforms.js';
import { escapeHtml, showToast, focusTargetCompaniesSection, updateSelectedCompaniesDisplay } from './ui.js';

// ── OpenAI streaming client ──────────────────────────────────────

const openai = new OpenAI({
    baseURL: '/api/ai',
    apiKey: 'not-needed',
    dangerouslyAllowBrowser: true
});

/**
 * Stream a chat completion. Calls onChunk(fullTextSoFar) on each token.
 * Returns the complete response text.
 */
async function streamChat(systemPrompt, userPrompt, onChunk) {
    const stream = await openai.chat.completions.create({
        model: 'gpt-4.1',
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ],
        stream: true
    });
    let full = '';
    for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
            full += content;
            if (onChunk) onChunk(full);
        }
    }
    return full;
}

/**
 * Non-streaming chat completion (for structured responses that need full parsing).
 */
async function chatComplete(systemPrompt, userPrompt) {
    const response = await openai.chat.completions.create({
        model: 'gpt-4.1',
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ]
    });
    return response.choices[0]?.message?.content || '';
}

// ── AI Query Optimization (streaming) ────────────────────────────

export async function optimizeQueryWithAI() {
    if (!state.currentQuery) {
        alert('Please generate a search query first.');
        return;
    }

    const btn = document.getElementById('aiOptimizeBtn');
    const btnText = document.getElementById('aiOptimizeBtnText');
    btn.classList.add('loading');
    btnText.textContent = 'Optimizing...';

    try {
        const jobTitle = document.getElementById('jobTitle').value.trim();
        const platform = state.currentPlatform;

        const systemPrompt = `You are an expert at Boolean search queries for recruiting.`;
        const userPrompt = `Analyze this search query and improve it to find better candidates:

Current Query: ${state.currentQuery}

Job Title: ${jobTitle}
Platform: ${platform}

Please provide:
1. An improved Boolean search query that will find more relevant candidates
2. Keep the site: operator for the platform
3. Add relevant skills, technologies, or keywords that are commonly associated with this role
4. Use proper Boolean operators (AND, OR, NOT, quotes for exact phrases)
5. Make sure the query is not too long (under 500 characters ideally)

Respond in this exact format:
QUERY: [your optimized query here]
EXPLANATION: [2-3 sentences explaining what you improved]`;

        // Show streaming indicator
        document.getElementById('aiOptimizedQuery').textContent = '';
        document.getElementById('aiExplanation').innerHTML = '<em>Thinking...</em>';
        document.getElementById('aiOptimizedResult').classList.remove('hidden');

        const response = await streamChat(systemPrompt, userPrompt, (partial) => {
            // Show partial response as it streams
            document.getElementById('aiOptimizedQuery').textContent = partial;
        });

        // Parse final response
        const queryMatch = response.match(/QUERY:\s*(.+?)(?=EXPLANATION:|$)/s);
        const explanationMatch = response.match(/EXPLANATION:\s*(.+)/s);

        if (queryMatch) {
            state.optimizedQuery = queryMatch[1].trim();
            document.getElementById('aiOptimizedQuery').textContent = state.optimizedQuery;
            document.getElementById('aiExplanation').innerHTML = explanationMatch
                ? `<strong>What AI improved:</strong> ${explanationMatch[1].trim()}`
                : '<strong>Query optimized by AI</strong>';
        } else {
            state.optimizedQuery = response.trim();
            document.getElementById('aiOptimizedQuery').textContent = state.optimizedQuery;
            document.getElementById('aiExplanation').innerHTML = '<strong>Query optimized by AI</strong>';
        }
    } catch (error) {
        console.error('AI optimization error:', error);
        alert('AI optimization failed: ' + error.message);
        document.getElementById('aiOptimizedResult').classList.add('hidden');
    } finally {
        btn.classList.remove('loading');
        btnText.textContent = 'AI Optimize Query';
    }
}

export function useOptimizedQuery() {
    if (state.optimizedQuery) {
        state.currentQuery = state.optimizedQuery;
        document.getElementById('queryText').value = state.optimizedQuery;
        document.getElementById('aiOptimizedResult').classList.add('hidden');
        document.getElementById('queryDisplay').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

// ── AI Company Suggestions (streaming) ───────────────────────────

export async function getAiCompanySuggestions() {
    const promptInput = document.getElementById('companyAiPrompt').value.trim();
    if (!promptInput) { alert('Please describe what kind of companies you\'re looking for.'); return; }
    const btn = document.getElementById('companyAiBtn');
    const btnText = document.getElementById('companyAiBtnText');
    const loadingEl = document.getElementById('companyAiLoading');
    const resultsEl = document.getElementById('companyAiResults');
    btn.disabled = true;
    btnText.textContent = 'Finding...';
    loadingEl.classList.remove('hidden');
    resultsEl.classList.add('hidden');
    try {
        const systemPrompt = `You are a recruiting sourcer helping identify target companies for candidate sourcing.
Given the user's description, suggest 10–15 well-known companies (or types of companies) that would be good targets.
Return ONLY a comma-separated list of company names. No numbering, no explanation, no bullet points.
Example format: Stripe, Square, Plaid, Brex, Ramp, Mercury, Chime`;
        const userPrompt = `What companies should we target for this search? ${promptInput}`;

        const response = await streamChat(systemPrompt, userPrompt, (partial) => {
            loadingEl.textContent = `Finding companies: ${partial.split(',').length} so far...`;
        });

        const names = response.split(/[,،、;|\n]/).map(s => s.trim()).filter(s => s.length > 0 && s.length < 80);
        state.aiSuggestedCompanies = [...new Set(names)];
        const chipsEl = document.getElementById('companyAiResultsChips');
        chipsEl.innerHTML = state.aiSuggestedCompanies.map(c =>
            `<div class="company-ai-chip" data-company="${c.replace(/"/g, '&quot;')}"><span>${escapeHtml(c)}</span><button type="button" class="add-company-btn" onclick="addSingleAiCompany(this)">Add</button></div>`
        ).join('');
        document.getElementById('companyAiResults').classList.remove('hidden');
    } catch (err) {
        alert(err.message || 'Could not get AI suggestions. Try again or use the preset lists below.');
    } finally {
        btn.disabled = false;
        btnText.textContent = 'Get company suggestions';
        loadingEl.classList.add('hidden');
    }
}

// ── Tech Stack Company Suggestions (streaming) ───────────────────

export async function getTechStackCompanySuggestions(isRefresh) {
    const companyInput = document.getElementById('techStackCompanyInput').value.trim();
    if (!companyInput && !isRefresh) { alert('Please enter a company name to find others with a similar tech stack.'); return; }
    const query = companyInput || (state.lastTechStackSearch && state.lastTechStackSearch.mode === 'company' ? state.lastTechStackSearch.query : '');
    if (!query) return;
    const btn = document.getElementById('techStackBtn');
    const btnText = document.getElementById('techStackBtnText');
    const loadingEl = document.getElementById('techStackLoading');
    const resultsEl = document.getElementById('techStackResults');
    const otherBtn = document.getElementById('techByTechBtn');
    btn.disabled = true;
    if (otherBtn) otherBtn.disabled = true;
    btnText.textContent = 'Finding...';
    loadingEl.textContent = isRefresh ? 'Finding more companies (different set)...' : 'Finding companies with similar tech stack...';
    loadingEl.classList.remove('hidden');
    resultsEl.classList.add('hidden');
    try {
        const avoidList = (isRefresh && state.techStackSuggestedCompanies.length) ? state.techStackSuggestedCompanies.map(c => c.name).join(', ') : '';
        const systemPrompt = `You are a recruiting sourcer. Given a company name, identify 10–15 OTHER companies that use a similar tech stack. Prioritize companies that recruiters often overlook: scale-ups, product-led tech companies, strong regional players, and great engineering cultures—NOT the usual FAANG/mega-cap list (avoid defaulting to Google, Meta, Amazon, Apple, Microsoft, Netflix unless the reference company is in that tier).

Think: Canva, Atlassian, Figma, Notion, Linear, Vercel, Zapier, GitLab, HashiCorp, Datadog, Twilio, Okta, Snowflake, MongoDB, Elastic, etc. For EACH company, list key technologies (languages, frameworks, infrastructure, tools).

Return one company per line. Format each line exactly as: CompanyName | Tech1, Tech2, Tech3
Example:
Figma | TypeScript, WebAssembly, C++, React
Linear | TypeScript, Go, React, PostgreSQL
Vercel | Node.js, React, Next.js, Edge

No numbering, no extra explanation. Only lines in that format.`;
        const excludeLine = avoidList ? `\n\nIMPORTANT: Return a DIFFERENT set. Do NOT include any of these (user already saw them): ${avoidList}. Suggest other companies instead.` : '';
        const userPrompt = `Find companies with a similar tech stack to: ${query}. For each company, include the technologies they use.${excludeLine}`;

        const response = await streamChat(systemPrompt, userPrompt, (partial) => {
            const count = partial.split('\n').filter(l => l.includes('|')).length;
            if (count > 0) loadingEl.textContent = `Found ${count} companies so far...`;
        });

        state.lastTechStackSearch = { mode: 'company', query };
        _parseTechStackResponse(response);
        _renderTechStackChips();
    } catch (err) {
        alert(err.message || 'Could not get tech stack suggestions. Make sure the app is on Quick and try again.');
    } finally {
        btn.disabled = false;
        if (otherBtn) otherBtn.disabled = false;
        btnText.textContent = 'Find similar tech stack companies';
        loadingEl.classList.add('hidden');
    }
}

export async function getCompaniesByTechSuggestions(isRefresh) {
    const techInput = document.getElementById('techStackTechInput').value.trim();
    if (!techInput && !isRefresh) { alert('Please enter technologies (e.g. Ruby, Python, React) to find companies that use them.'); return; }
    const techList = techInput ? techInput.split(/[,،、;\n]+/).map(s => s.trim()).filter(Boolean) : (state.lastTechStackSearch && state.lastTechStackSearch.mode === 'tech' ? state.lastTechStackSearch.query.split(/[,،、;\n]+/).map(s => s.trim()).filter(Boolean) : []);
    if (techList.length === 0 && !isRefresh) { alert('Please enter at least one technology.'); return; }
    if (techList.length === 0) return;
    const btn = document.getElementById('techByTechBtn');
    const btnText = document.getElementById('techByTechBtnText');
    const loadingEl = document.getElementById('techStackLoading');
    const resultsEl = document.getElementById('techStackResults');
    const otherBtn = document.getElementById('techStackBtn');
    btn.disabled = true;
    if (otherBtn) otherBtn.disabled = true;
    btnText.textContent = 'Finding...';
    loadingEl.textContent = isRefresh ? 'Finding more companies (different set)...' : 'Finding companies that use this tech...';
    loadingEl.classList.remove('hidden');
    resultsEl.classList.add('hidden');
    try {
        const techStr = techList.join(', ');
        const avoidList = (isRefresh && state.techStackSuggestedCompanies.length) ? state.techStackSuggestedCompanies.map(c => c.name).join(', ') : '';
        const systemPrompt = `You are a recruiting sourcer. The user wants companies that use these technologies: ${techStr}.

List 10–15 companies that use these technologies. Prioritize companies recruiters often overlook: scale-ups, product-led tech, strong regional players—NOT the usual FAANG/mega-cap default.

Think: Stripe, Shopify, Figma, Notion, Linear, Vercel, Zapier, GitLab, HashiCorp, Datadog, Twilio, Okta, MongoDB, Elastic, etc. For EACH company, list key technologies they use.

Return one company per line. Format each line exactly as: CompanyName | Tech1, Tech2, Tech3
No numbering, no extra explanation. Only lines in that format.`;
        const excludeLine = avoidList ? `\n\nIMPORTANT: Return a DIFFERENT set. Do NOT include any of these (user already saw them): ${avoidList}. Suggest other companies instead.` : '';
        const userPrompt = `Find companies that use: ${techStr}. For each company, include the technologies they use.${excludeLine}`;

        const response = await streamChat(systemPrompt, userPrompt, (partial) => {
            const count = partial.split('\n').filter(l => l.includes('|')).length;
            if (count > 0) loadingEl.textContent = `Found ${count} companies so far...`;
        });

        state.lastTechStackSearch = { mode: 'tech', query: techStr };
        _parseTechStackResponse(response);
        _renderTechStackChips();
    } catch (err) {
        alert(err.message || 'Could not get suggestions. Make sure the app is on Quick and try again.');
    } finally {
        btn.disabled = false;
        if (otherBtn) otherBtn.disabled = false;
        btnText.textContent = 'Find companies using this tech';
        loadingEl.classList.add('hidden');
    }
}

function _parseTechStackResponse(response) {
    state.techStackSuggestedCompanies = [];
    response.split(/\n/).forEach(line => {
        const lineTrim = line.trim();
        if (!lineTrim) return;
        const pipeIdx = lineTrim.indexOf(' | ');
        if (pipeIdx > 0) {
            const name = lineTrim.slice(0, pipeIdx).trim();
            const tech = lineTrim.slice(pipeIdx + 3).trim();
            if (name.length > 0 && name.length < 80) state.techStackSuggestedCompanies.push({ name, tech });
        } else {
            const name = lineTrim.replace(/^[-*•]\s*/, '').trim();
            if (name.length > 0 && name.length < 80) state.techStackSuggestedCompanies.push({ name, tech: '' });
        }
    });
}

function _renderTechStackChips() {
    const chipsEl = document.getElementById('techStackResultsChips');
    chipsEl.innerHTML = state.techStackSuggestedCompanies.map(c => {
        const techHtml = c.tech ? `<span class="chip-tech-tooltip"><strong>Technologies</strong>${escapeHtml(c.tech)}</span>` : '';
        const chipClass = c.tech ? 'company-ai-chip chip-with-tech' : 'company-ai-chip';
        return `<div class="${chipClass}" data-company="${c.name.replace(/"/g, '&quot;')}"><span>${escapeHtml(c.name)}</span>${techHtml}<button type="button" class="add-company-btn" onclick="addSingleTechStackCompany(this)">Add</button></div>`;
    }).join('');
    document.getElementById('techStackResults').classList.remove('hidden');
}

export function refreshTechStackSuggestions() {
    if (!state.lastTechStackSearch) return;
    if (state.lastTechStackSearch.mode === 'company') getTechStackCompanySuggestions(true);
    else getCompaniesByTechSuggestions(true);
}

// ── Profile Analysis (streaming) ─────────────────────────────────

export async function handleProfilePdfUpload(ev) {
    const file = ev.target.files && ev.target.files[0];
    if (!file || file.type !== 'application/pdf') return;
    if (typeof pdfjsLib === 'undefined') { alert('PDF support is loading. Try again in a moment.'); ev.target.value = ''; return; }
    const textarea = document.getElementById('profilePasteInput');
    textarea.placeholder = 'Extracting text from PDF...';
    textarea.value = '';
    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            fullText += content.items.map(item => item.str || '').join(' ') + '\n';
        }
        textarea.value = fullText.trim();
        textarea.placeholder = 'Or paste profile or resume text here. If you upload a PDF, we\'ll fill this for you.';

        // Persist the PDF via quick.fs (Phase 3c)
        if (typeof window.uploadResumeFile === 'function') {
            window.uploadResumeFile(file);
        }
    } catch (err) {
        console.error(err);
        alert('Could not read PDF. Try pasting the text instead.');
        textarea.placeholder = 'Or paste profile or resume text here.';
    }
    ev.target.value = '';
}

export async function analyzeProfileFromPaste() {
    const text = document.getElementById('profilePasteInput').value.trim();
    const linkedInUrl = document.getElementById('profileLinkedInUrl').value.trim();
    const linkedInOnlyMsg = document.getElementById('profileLinkedInOnlyMessage');

    if (!text || text.length < 20) {
        if (linkedInUrl) {
            try { window.open(linkedInUrl, '_blank', 'noopener'); } catch (e) {}
            linkedInOnlyMsg.classList.remove('hidden');
            document.getElementById('profilePasteInput').focus();
            return;
        }
        alert('Add a LinkedIn profile URL (we\'ll open it so you can save as PDF), or upload a PDF / paste profile text.');
        return;
    }
    linkedInOnlyMsg.classList.add('hidden');
    const btn = document.getElementById('profileAnalyzeBtn');
    const btnText = document.getElementById('profileAnalyzeBtnText');
    const loadingEl = document.getElementById('profileAnalyzeLoading');
    const resultEl = document.getElementById('profileResultBlock');
    btn.disabled = true;
    btnText.textContent = 'Analyzing...';
    loadingEl.classList.remove('hidden');
    resultEl.classList.add('hidden');
    try {
        const profileSource = linkedInUrl ? `LinkedIn profile (user provided URL for reference): ${linkedInUrl}\n\nProfile or resume content:\n` : 'Profile or resume content:\n';
        const systemPrompt = `You are a recruiting sourcer. Analyze this candidate profile (or resume) and extract search terms to find SIMILAR high-caliber candidates.`;
        const userPrompt = `${profileSource}
${text.slice(0, 4000)}

Respond in this exact format (use the labels as shown):
JOB_TITLE: [one primary job title that fits this profile, e.g. Senior Software Engineer]
INCLUDE_KEYWORDS: [comma-separated skills, technologies, or keywords to include in a boolean search]
TARGET_COMPANIES: [comma-separated list of 3-6 similar companies or types, or "none"]
FEEDBACK: [1-2 sentences on what makes this profile strong and what to look for in similar candidates]
BOOLEAN_QUERY: [a complete boolean search query starting with site:linkedin.com/in/ to find similar profiles. Use quotes for phrases, OR/AND, exclude recruiter/HR. Keep under 400 characters.]`;

        // Stream with progress feedback
        loadingEl.textContent = 'AI is analyzing the profile...';
        const response = await streamChat(systemPrompt, userPrompt, (partial) => {
            const lines = partial.split('\n').filter(l => l.trim());
            loadingEl.textContent = `Analyzing... (${lines.length} fields extracted)`;
        });

        const jobTitleMatch = response.match(/JOB_TITLE:\s*(.+?)(?=\n[A-Z_]+:|$)/s);
        const keywordsMatch = response.match(/INCLUDE_KEYWORDS:\s*(.+?)(?=\n[A-Z_]+:|$)/s);
        const companiesMatch = response.match(/TARGET_COMPANIES:\s*(.+?)(?=\n[A-Z_]+:|$)/s);
        const feedbackMatch = response.match(/FEEDBACK:\s*(.+?)(?=\n[A-Z_]+:|$)/s);
        const queryMatch = response.match(/BOOLEAN_QUERY:\s*(.+?)(?=\n|$)/s);

        const jobTitle = jobTitleMatch ? jobTitleMatch[1].trim() : '';
        const includeKeywords = keywordsMatch ? keywordsMatch[1].trim() : '';
        const targetCompaniesRaw = companiesMatch ? companiesMatch[1].trim() : '';
        const targetCompanies = targetCompaniesRaw && targetCompaniesRaw.toLowerCase() !== 'none'
            ? targetCompaniesRaw.split(',').map(s => s.trim()).filter(Boolean) : [];
        const feedback = feedbackMatch ? feedbackMatch[1].trim() : 'Profile analyzed.';
        const query = queryMatch ? queryMatch[1].trim() : '';

        state.lastProfileAnalysis = { jobTitle, includeKeywords, targetCompanies, feedback, query };

        document.getElementById('profileFeedback').textContent = feedback;
        document.getElementById('profileSuggestions').innerHTML =
            (jobTitle ? `<p><strong>Job title:</strong> ${escapeHtml(jobTitle)}</p>` : '') +
            (includeKeywords ? `<p><strong>Keywords:</strong> ${escapeHtml(includeKeywords)}</p>` : '') +
            (targetCompanies.length ? `<p><strong>Target companies:</strong> ${escapeHtml(targetCompanies.join(', '))}</p>` : '');
        document.getElementById('profileQueryText').textContent = query || 'No query generated.';
        resultEl.classList.remove('hidden');
    } catch (err) {
        alert(err.message || 'Could not analyze profile. Try again.');
    } finally {
        btn.disabled = false;
        btnText.textContent = 'Analyze & get search terms';
        loadingEl.classList.add('hidden');
    }
}

// ── AI Email Generation (streaming) ──────────────────────────────

export function generateAIEmail() {
    const aiOptions = document.getElementById('aiEmailOptions');
    aiOptions.classList.toggle('hidden');
    document.querySelectorAll('.tone-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector('.tone-btn.ai-tone').classList.add('active');
}

export async function generateAIEmailWithOptions() {
    const candidateName = document.getElementById('candidateName').value.trim() || '[Candidate Name]';
    const specificSkill = document.getElementById('specificSkill').value.trim();
    const tone = document.getElementById('aiEmailTone').value;
    const btn = document.getElementById('aiEmailBtn');
    const btnText = document.getElementById('aiEmailBtnText');
    btn.classList.add('loading');
    btnText.textContent = 'Generating...';
    try {
        const systemPrompt = `You are a recruiting email writer for Shopify.`;
        const userPrompt = `Write a recruiting outreach email for a ${state.currentJobTitle} position at Shopify.

Context:
- Candidate name: ${candidateName}
- Job title being recruited for: ${state.currentJobTitle}
- Tone: ${tone}
${specificSkill ? `- Specific skill to mention: ${specificSkill}` : ''}

Requirements:
- Keep it concise (under 150 words)
- Be genuine and personable, not generic
- Mention Shopify and what makes it an exciting place to work
- Include a clear call to action
- Use the specified tone (${tone})
- Sign off with [Your Name] as a placeholder

Write only the email, no explanations or subject lines.`;

        // Stream the email into the template area live
        const emailEl = document.getElementById('emailTemplate');
        emailEl.textContent = '';
        const response = await streamChat(systemPrompt, userPrompt, (partial) => {
            emailEl.textContent = partial;
        });

        if (!response.trim()) throw new Error('AI returned empty response');
    } catch (error) {
        console.error('AI email generation error:', error);
        alert(error.message || 'Failed to generate AI email. Please try again.');
    } finally {
        btn.classList.remove('loading');
        btnText.textContent = 'Generate with AI';
    }
}

// ── AI Title Suggestions ─────────────────────────────────────────

export function getAISuggestions() {
    const jobTitle = document.getElementById('jobTitle').value.trim().toLowerCase();
    if (!jobTitle) { alert('Please enter a job title first.'); return; }

    let suggestions = [];
    for (const [key, synonyms] of Object.entries(jobTitleSynonyms)) {
        if (jobTitle.includes(key) || synonyms.some(s => jobTitle.includes(s))) {
            suggestions = [...synonyms, key];
            break;
        }
    }
    if (suggestions.length === 0) {
        if (jobTitle.includes('engineer')) suggestions = ['software engineer', 'senior engineer', 'staff engineer', 'principal engineer'];
        else if (jobTitle.includes('developer')) suggestions = ['software developer', 'web developer', 'full stack developer', 'senior developer'];
        else if (jobTitle.includes('manager')) suggestions = ['engineering manager', 'product manager', 'project manager', 'technical program manager'];
        else if (jobTitle.includes('design')) suggestions = ['product designer', 'ux designer', 'ui designer', 'visual designer', 'senior designer'];
        else if (jobTitle.includes('data')) suggestions = ['data scientist', 'data analyst', 'data engineer', 'analytics engineer'];
        else if (jobTitle.includes('analyst')) suggestions = ['business analyst', 'data analyst', 'product analyst', 'systems analyst'];
        else suggestions = ['senior ' + jobTitle, 'lead ' + jobTitle, 'staff ' + jobTitle, 'principal ' + jobTitle];
    }
    suggestions = [...new Set(suggestions)].filter(s => s.toLowerCase() !== jobTitle);
    const panel = document.getElementById('suggestionsPanel');
    if (suggestions.length > 0) {
        document.getElementById('suggestionChips').innerHTML = suggestions.map(s =>
            `<button class="suggestion-chip" onclick="addSuggestion('${s}')">${s}</button>`
        ).join('');
    } else {
        document.getElementById('suggestionChips').innerHTML = '<span style="color: var(--text-secondary); font-size: 13px;">No suggestions available for this title.</span>';
    }
    panel.classList.remove('hidden');
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── AI Scout — MCP Agent with Vault access ───────────────────────

let scoutAgent = null;
let mcpServer = null;

async function initScoutAgent() {
    if (scoutAgent) return scoutAgent;

    // Configure the OpenAI Agents SDK to use Quick's AI proxy
    setDefaultOpenAIClient(openai);

    // Connect to Vault MCP server
    if (typeof QuickMCPServerStreamableHttp !== 'undefined') {
        mcpServer = new QuickMCPServerStreamableHttp({
            url: `${window.location.origin}/api/ai/mcp/vault_set`,
            name: 'vault_set'
        });
        await mcpServer.connect();
    }

    scoutAgent = new Agent({
        name: 'AI Scout',
        model: 'gpt-4.1',
        instructions: `You are AI Scout, a talent sourcing assistant at Shopify. You have access to Vault — Shopify's internal knowledge base — via MCP tools.

Use your tools to help recruiters and sourcers with:
- Looking up team information, team leads, and org structure
- Finding open headcount and hiring managers for specific teams
- Searching for team context to inform sourcing strategies
- Understanding what projects teams are working on

Always be concise and actionable. Format your responses clearly with bullet points where appropriate. If you can't find something, say so clearly.`,
        mcpServers: mcpServer ? [mcpServer] : []
    });

    return scoutAgent;
}

export async function runAiScout() {
    const input = document.getElementById('aiScoutInput').value.trim();
    if (!input) { alert('Please enter a question for AI Scout.'); return; }

    const btn = document.getElementById('aiScoutBtn');
    const btnText = document.getElementById('aiScoutBtnText');
    const loadingEl = document.getElementById('aiScoutLoading');
    const resultEl = document.getElementById('aiScoutResult');
    const outputEl = document.getElementById('aiScoutOutput');

    btn.disabled = true;
    btnText.textContent = 'Searching...';
    loadingEl.classList.remove('hidden');
    resultEl.classList.add('hidden');
    outputEl.textContent = '';

    try {
        const agent = await initScoutAgent();

        const result = await run(agent, input, { stream: true });

        // Process streaming events
        let fullOutput = '';
        resultEl.classList.remove('hidden');

        for await (const event of result) {
            if (event.type === 'raw_model_stream_event') {
                const content = event.data?.delta?.content || event.data?.delta;
                if (content) {
                    fullOutput += content;
                    outputEl.textContent = fullOutput;
                }
            }
            // Show tool usage in loading indicator
            if (event.type === 'run_item_stream_event' && event.name === 'tool_call_started') {
                loadingEl.textContent = `Using tool: ${event.item.name}...`;
            }
        }

        await result.completed;

        if (!fullOutput.trim()) {
            outputEl.textContent = 'AI Scout could not find relevant information. Try rephrasing your question.';
        }
    } catch (error) {
        console.error('AI Scout error:', error);
        outputEl.textContent = `Error: ${error.message || 'AI Scout encountered an error. Make sure you\'re running on Quick.'}`;
        resultEl.classList.remove('hidden');
    } finally {
        btn.disabled = false;
        btnText.textContent = 'Ask AI Scout';
        loadingEl.classList.add('hidden');
    }
}
