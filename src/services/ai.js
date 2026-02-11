// AI service — OpenAI streaming + multi-agent orchestration

import OpenAI from 'openai';

let openai = null;

function getClient() {
  if (!openai) {
    openai = new OpenAI({
      baseURL: window.location.origin + '/api/ai',
      apiKey: 'not-needed',
      dangerouslyAllowBrowser: true,
    });
  }
  return openai;
}

// ── Streaming chat ──
export async function streamChat(systemPrompt, userPrompt, onChunk) {
  const stream = await getClient().chat.completions.create({
    model: 'gpt-4.1',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    stream: true,
  });
  let full = '';
  for await (const chunk of stream) {
    const c = chunk.choices[0]?.delta?.content;
    if (c) { full += c; onChunk?.(full); }
  }
  return full;
}

// ── Non-streaming chat ──
export async function chatComplete(systemPrompt, userPrompt) {
  const r = await getClient().chat.completions.create({
    model: 'gpt-4.1',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });
  return r.choices[0]?.message?.content || '';
}

// ── Query optimization ──
export async function optimizeQuery(currentQuery, jobTitle, platform, onChunk) {
  return streamChat(
    'You are an expert at Boolean search queries for recruiting.',
    `Improve this search query:\n\nQuery: ${currentQuery}\nJob Title: ${jobTitle}\nPlatform: ${platform}\n\nRespond:\nQUERY: [improved query]\nEXPLANATION: [2 sentences]`,
    onChunk,
  );
}

// ── Company suggestions ──
export async function suggestCompanies(description, onChunk) {
  return streamChat(
    'You are a recruiting sourcer helping identify target companies. Return ONLY a comma-separated list of 10-15 company names.',
    `What companies should we target? ${description}`,
    onChunk,
  );
}

// ── Tech stack companies ──
export async function suggestTechStackCompanies(query, mode, exclude, onChunk) {
  const sys = mode === 'company'
    ? `Given a company name, identify 10-15 OTHER companies with a similar tech stack. For each: CompanyName | Tech1, Tech2. One per line.`
    : `Given technologies, find 10-15 companies that use them. Format: CompanyName | Tech1, Tech2. One per line.`;
  const prompt = mode === 'company'
    ? `Find companies with a similar tech stack to: ${query}.${exclude ? ` Exclude: ${exclude}` : ''}`
    : `Find companies using: ${query}.${exclude ? ` Exclude: ${exclude}` : ''}`;
  return streamChat(sys, prompt, onChunk);
}

// ── Profile analysis ──
export async function analyzeProfile(text, linkedInUrl, onChunk) {
  const sys = 'You are a recruiting sourcer. Analyze this profile and extract search terms to find SIMILAR candidates.';
  const prompt = `${linkedInUrl ? `LinkedIn: ${linkedInUrl}\n\n` : ''}Profile:\n${text.slice(0, 4000)}\n\nRespond:\nJOB_TITLE: [title]\nINCLUDE_KEYWORDS: [comma-separated]\nTARGET_COMPANIES: [comma-separated or "none"]\nFEEDBACK: [1-2 sentences]\nBOOLEAN_QUERY: [complete query starting with site:linkedin.com/in/]`;
  return streamChat(sys, prompt, onChunk);
}

// ── AI email ──
export async function generateEmail(jobTitle, candidateName, tone, specificSkill, onChunk) {
  return streamChat(
    'You are a recruiting email writer for Shopify.',
    `Write a recruiting outreach email for a ${jobTitle} at Shopify.\nCandidate: ${candidateName}\nTone: ${tone}\n${specificSkill ? `Mention skill: ${specificSkill}` : ''}\nKeep under 150 words. Be genuine. Include [Your Name] placeholder.`,
    onChunk,
  );
}

// ── Multi-Agent System ──
let agents = {};
let mcpServer = null;

export async function initAgents() {
  if (agents.sourcer) return agents;
  const { Agent, setDefaultOpenAIClient } = await import('@openai/agents');
  setDefaultOpenAIClient(getClient());

  // MCP
  if (typeof QuickMCPServerStreamableHttp !== 'undefined') {
    try {
      mcpServer = new QuickMCPServerStreamableHttp({
        url: `${window.location.origin}/api/ai/mcp/vault_set`,
        name: 'vault_set',
      });
      await mcpServer.connect();
    } catch (e) { console.warn('MCP init failed:', e); }
  }

  const mcpServers = mcpServer ? [mcpServer] : [];

  agents.sourcer = new Agent({
    name: 'Sourcer Agent',
    model: 'gpt-4.1',
    instructions: `You are a Sourcer Agent at Shopify. Given a role description, autonomously:
1. Build optimized boolean search queries for multiple platforms (LinkedIn, GitHub, etc.)
2. Suggest target companies with similar tech stacks
3. Identify talent signals to look for
4. If you have Vault access, look up team info and open headcount.
Be concise and actionable. Format with headers and bullet points.`,
    mcpServers,
  });

  agents.screener = new Agent({
    name: 'Screener Agent',
    model: 'gpt-4.1',
    instructions: `You are a Screener Agent at Shopify. Analyze candidate profiles against role requirements:
1. Score candidates on a 1-10 scale with justification
2. Flag key strengths and potential concerns
3. Extract structured data: skills, experience level, notable companies
4. Compare against the ideal candidate profile.
Be thorough but concise.`,
    mcpServers,
  });

  agents.outreach = new Agent({
    name: 'Outreach Agent',
    model: 'gpt-4.1',
    instructions: `You are an Outreach Agent at Shopify. Draft personalized recruiting emails:
1. Reference specific candidate achievements or experience
2. Explain why Shopify is exciting for this particular candidate
3. If you have Vault access, include relevant team/project details
4. Create 2-3 email variations in different tones.
Be genuine, not generic.`,
    mcpServers,
  });

  return agents;
}

export async function runAgent(agentName, input, onEvent) {
  const a = await initAgents();
  const agent = a[agentName];
  if (!agent) throw new Error(`Unknown agent: ${agentName}`);

  const { run } = await import('@openai/agents');
  const result = await run(agent, input, { stream: true });

  let output = '';
  for await (const event of result) {
    if (event.type === 'raw_model_stream_event') {
      const content = event.data?.delta?.content || event.data?.delta;
      if (content) { output += content; onEvent?.({ type: 'content', content: output }); }
    }
    if (event.type === 'run_item_stream_event' && event.name === 'tool_call_started') {
      onEvent?.({ type: 'tool', name: event.item.name });
    }
  }
  await result.completed;
  return output;
}

export function getClient_() { return getClient(); }
