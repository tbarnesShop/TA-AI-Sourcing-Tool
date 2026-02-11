# Quick Platform Learnings

> Everything learned about building real applications on Quick, drawn from local hackday projects (deepest-research, interview-coach, mermaid-flow), MCP research across Dev/Vault/Slack, and the hd-tb1 (talent-scout) codebase itself.
>
> **Our site:** https://hd-tb1.quick.shopify.io/

---

## 1. Evolution: From index.html to Application

### The Journey

Quick sites naturally evolve through three stages. The deepest-research project is the clearest example of this evolution path.

| Stage | Description | When to Use | Lines of Code |
|-------|-------------|-------------|---------------|
| **Single File** | Everything in one `index.html` | Prototypes, demos, < 500 lines | ~100-500 |
| **ES6 Modules** | Split into `src/` with native imports | Real tools, 500-2000 lines | ~250/module |
| **Build System** | Vite + React + TypeScript | Large apps, > 2000 lines | Full framework |

### Stage 1: Single `index.html` (where hd-tb1 is now)

- All HTML, CSS, and JS in one file
- Quick APIs loaded via `<script src="/client/quick.js"></script>`
- Works immediately, no build step
- Fast to iterate but hard to maintain at scale

### Stage 2: ES6 Modules (no build required)

The deepest-research project successfully migrated from ~1700 lines in a single file to this structure:

```
deepest-research/
├── index.html              # 247 lines - HTML structure only
├── src/
│   ├── main.js            # 850 lines - Entry point & workflows
│   ├── database.js        # 175 lines - Quick DB abstraction
│   ├── orchestrator.js    # 215 lines - AI agent coordination
│   ├── ui.js              # 300 lines - Real-time UI updates
│   └── utils.js           # 155 lines - State & utilities
├── AGENTS.md
└── README.md
```

**Key technique** - native ES6 imports, no transpiler:

```html
<!-- index.html -->
<script type="module" src="./src/main.js"></script>
```

```javascript
// src/main.js
import { ResearchDatabase } from './database.js';
import { ResearchOrchestrator } from './orchestrator.js';
import { StreamingUI } from './ui.js';
import { ResearchState, initializeMCPServers } from './utils.js';
```

### Stage 3: Vite + React (optional, for large apps)

```bash
npm create vite@latest my-app -- --template react-ts
npm run build
quick deploy dist my-subdomain
```

SPA routing requires a `200.html` fallback file. Reference: https://quick-rr.quick.shopify.io/

---

## 2. Architecture Patterns That Work

### Pattern 1: Class-Based Module Separation

Wrap each concern in a class. This is the pattern deepest-research uses successfully:

```javascript
// database.js - Data layer
export class ResearchDatabase {
  constructor() {
    this.sessions = quick.db.collection('research_sessions');
  }
  async createSession(prompt, email) { /* ... */ }
  async updateSession(id, data) { /* ... */ }
}

// orchestrator.js - Business logic / AI coordination
export class ResearchOrchestrator {
  async analyzePrompt(prompt, onStream) { /* ... */ }
  async runTaskAgent(config, context, mcpServers, callbacks) { /* ... */ }
  async runSynthesisAgent(outputs, onStream) { /* ... */ }
}

// ui.js - Presentation layer
export class StreamingUI {
  showPhase(phaseName) { /* ... */ }
  showToast(message, type) { /* ... */ }
  createAgentCard(agentConfig) { /* ... */ }
  appendToAgent(agentId, content) { /* ... */ }
}

// utils.js - State & helpers
export class ResearchState {
  currentSession = null;
  phase = 'input';
  questions = [];
  agents = [];
  agentControllers = new Map();
}
```

### Pattern 2: Service/Orchestrator for AI Workflows

Keep AI coordination in a dedicated orchestrator that handles streaming, tool calls, and error recovery:

```javascript
export class ResearchOrchestrator {
  async runTaskAgent(config, context, mcpServers, callbacks) {
    const agent = new Agent({
      name: config.name,
      model: 'gpt-5.1',
      instructions: config.instructions,
      mcpServers: mcpServers
    });

    const result = await run(agent, context, { stream: true });

    for await (const event of result) {
      if (event.type === 'raw_model_stream_event') {
        callbacks.onContent(event.data?.delta?.content);
      }
      if (event.type === 'run_item_stream_event' && event.name === 'tool_call_started') {
        callbacks.onToolCall(event.item.name);
      }
    }

    await result.completed;
  }
}
```

### Pattern 3: Centralized State Management

Avoid global variables. Use a state class that makes updates predictable:

```javascript
export class AppState {
  currentSession = null;
  phase = 'input';        // 'input' | 'analyzing' | 'researching' | 'synthesizing' | 'complete'
  agents = [];
  activeControllers = new Map();  // For abort support
  uploadedContexts = [];

  reset() {
    this.currentSession = null;
    this.phase = 'input';
    this.agents = [];
    this.activeControllers.forEach(c => c.abort());
    this.activeControllers.clear();
  }
}
```

---

## 3. Quick API Capabilities (Complete Reference)

### 3.1 Database (`quick.db`)

Firebase-like JSON database with real-time updates. Each site has its own isolated database.

```javascript
const collection = quick.db.collection("candidates");

// CRUD
const doc = await collection.create({ name: "Jane", role: "SWE" });
const all = await collection.find();
const one = await collection.findById("id");
await collection.update("id", { status: "contacted" });
await collection.delete("id");

// Advanced querying
const results = await collection
  .where({ status: "active", "skills.primary": "React" })
  .select(["name", "role", "created_at"])
  .limit(10)
  .find();

// Comparison operators (from source code)
await collection.where({ experience: { $gt: 5 } }).find();
await collection.where({ status: { $in: ["active", "pending"] } }).find();
await collection.where({ tags: { $contains: "senior" } }).find();

// Real-time subscriptions (SSE-based)
const unsubscribe = collection.subscribe({
  onCreate: (doc) => renderNewCandidate(doc),
  onUpdate: (doc) => updateCandidateCard(doc),
  onDelete: (id) => removeCandidateCard(id),
});
```

**Tips:**
- Auto-generated UUIDs for document IDs
- Auto-managed `created_at` and `updated_at` timestamps
- Collections created automatically on first use (no schema required)
- Manage data visually at https://db.quick.shopify.io/

### 3.2 AI (`quick.ai` / OpenAI Proxy)

Pre-authenticated OpenAI-compatible API. No keys needed.

```javascript
import OpenAI from 'https://cdn.jsdelivr.net/npm/openai/+esm';

const openaiClient = new OpenAI({
  baseURL: `/api/ai`,
  apiKey: 'not-needed',  // Quick handles auth
  dangerouslyAllowBrowser: true
});

// Streaming chat completions
const stream = await openaiClient.chat.completions.create({
  model: 'gpt-5.1',
  messages: [
    { role: 'system', content: 'You are a recruiting assistant' },
    { role: 'user', content: prompt }
  ],
  stream: true,
});

let fullResponse = '';
for await (const chunk of stream) {
  const content = chunk.choices[0]?.delta?.content;
  if (content) {
    fullResponse += content;
    updateUI(fullResponse);  // Real-time UI updates
  }
}
```

### 3.3 MCP Integration (Agentic Workflows)

The most powerful Quick capability. Connects AI agents to internal Shopify tools.

```html
<script src="https://quick.shopify.io/QuickMCPServerStreamableHttp.js"></script>
```

```javascript
import { Agent, run, setDefaultOpenAIClient } from 'https://cdn.jsdelivr.net/npm/@openai/agents/+esm';

setDefaultOpenAIClient(openaiClient);

// Connect to Vault MCP (search internal docs, projects, people)
const vaultMcp = new QuickMCPServerStreamableHttp({
  url: `${window.location.origin}/api/ai/mcp/vault_set`,
  name: 'vault_set'
});
await vaultMcp.connect();

// Create agent with tool access
const agent = new Agent({
  name: 'Sourcing Assistant',
  model: 'gpt-5.1',
  instructions: 'You help find and evaluate candidates using internal tools',
  mcpServers: [vaultMcp]
});

// Run with streaming
const result = await run(agent, userQuery, { stream: true });

for await (const event of result) {
  if (event.type === 'raw_model_stream_event') {
    const content = event.data?.delta?.content || event.data?.delta;
    if (content) outputEl.textContent += content;
  }
  if (event.type === 'run_item_stream_event' && event.name === 'tool_call_started') {
    console.log(`Tool called: ${event.item.name}`);
  }
}
await result.completed;
```

**Available MCP servers via Quick proxy:**
- `vault_set` - Search Vault pages, projects, users, teams, missions
- Additional MCP servers accessible at `/api/ai/mcp/{server_name}`

**Advanced: Site-to-site MCP** - One Quick site can call another's MCP endpoint for cross-site tool access.

### 3.4 File Storage (`quick.fs`)

```javascript
// Upload with progress tracking
const result = await quick.fs.uploadFile(file, {
  onProgress: (progress) => console.log(`${progress.percentage}%`),
});
// Returns: { files: [{ url, fullUrl, size, mimeType }] }
// Files served at: https://{site}.quick.shopify.io/files/{filename}

// Multiple files with naming strategy
await quick.fs.upload(files, { strategy: "original" });
// Strategies: 'uuid', 'timestamp', 'hybrid' (default), 'original'
```

### 3.5 WebSocket (`quick.socket`)

Real-time multiplayer experiences. Rooms auto-isolated by subdomain.

```javascript
const room = quick.socket.room("sourcing-session");

room.on("user:join", (user) => showCollaborator(user));
room.on("user:leave", (user) => removeCollaborator(user));
room.on("user:state", (prev, next, user) => updateCursor(user));

await room.join();

// room.users is a live Map<socketId, User>
// User: { socketId, name, email, slackHandle, slackId, slackImageUrl, title, state }

// Update your state (partial merge on server)
room.updateUserState({ viewing: "candidate-123" });

// Custom events
room.emit("candidate-found", { id: "123", name: "Jane" });
room.on("candidate-found", (data, user) => notifyTeam(data, user));
```

### 3.6 Slack (`quick.slack`)

Send messages, alerts, tables, and code to Slack channels.

```javascript
// Simple message
await quick.slack.sendMessage("W02AJD7R7LQ", "New candidate found!");

// Rich blocks
await quick.slack.sendMessage("W02AJD7R7LQ", "Candidate Alert", {
  blocks: [{
    type: "section",
    text: { type: "mrkdwn", text: "*New match found* for Senior SWE role" }
  }]
});

// Alerts (info/warning/error/success)
await quick.slack.sendAlert("W02AJD7R7LQ", "Pipeline updated", "success");

// Tables
await quick.slack.sendTable("#recruiting", "Weekly Pipeline", 
  ["Stage", "Count"],
  [["Sourced", 12], ["Screened", 5], ["Interview", 3]]
);
```

### 3.7 Data Warehouse (`quick.dw`)

Query BigQuery directly from the browser (OAuth required).

```javascript
// Request BigQuery permissions
const authResult = await quick.auth.requestScopes([
  "https://www.googleapis.com/auth/bigquery",
]);

// Run queries
const results = await quick.dw.querySync(
  "SELECT * FROM `shopify-dw.dataset.table` WHERE status = @status",
  { name: "status", value: "active" },
  { timeoutMs: 60000, maxResults: 1000 }
);
```

### 3.8 Identity (`quick.id`)

Built-in user identity from Google auth.

```javascript
const user = await quick.id.waitForUser();
// { email, firstName, fullName, timestamp, slackImageUrl, slackHandle, slackId, title, github }

console.log(quick.id.email);     // "tyler.barnes@shopify.com"
console.log(quick.id.fullName);  // "Tyler Barnes"
```

### 3.9 OAuth (`quick.auth`) - Hidden Power Feature

Multi-provider OAuth for direct API access.

```javascript
// Google (Gmail, Sheets, BigQuery, etc.)
const token = await quick.auth.getToken([
  'https://www.googleapis.com/auth/gmail.readonly'
]);
// Use token.access_token with fetch or gapi

// GitHub OAuth
const ghToken = await quick.auth.github.getToken(['repo', 'user']);

// Slack OAuth
const slackToken = await quick.auth.slack.getToken(['chat:write', 'users:read']);

// Revoke any provider
await quick.auth.revoke();
await quick.auth.github.revoke();
await quick.auth.slack.revoke();
```

### 3.10 Site Management (`quick.site`)

Programmatically create, manage, and delete Quick sites.

```javascript
// Create a site from code
const html = `<!DOCTYPE html><html><body><h1>Hello</h1></body></html>`;
const file = new File([new Blob([html])], "index.html");
const result = await quick.site.create("my-site", [file]);

// Check if site exists
const info = await quick.site.get("my-site");

// Delete
await quick.site.delete("my-site", { confirm: true });
```

---

## 4. Development Workflow

### Local Development

Two approaches:

**Option A: `quick serve` (recommended for simple sites)**
```bash
cd my-project
quick serve
# Opens at http://my-project.quick.localhost:1337
# Full API access (db, ai, fs, socket)
```

**Option B: Local dev bridge (for Vite/React apps)**
```html
<!-- Add to index.html -->
<script src="https://tools.quick.shopify.io/tools.js"></script>
```
```bash
npm run dev  # Start local dev server at localhost:5173
# Then visit: https://my-site.quick.shopify.io?local=http://localhost:5173
```

Benefits of the bridge:
- Hot reload from local dev server
- Full Quick API access via production domain
- Real authentication
- Test with real data

### Deployment

```bash
# Simple (no build)
quick deploy . my-subdomain

# With build system
npm run build
quick deploy dist my-subdomain
```

### AI Context Files

```bash
quick init  # Scaffolds AGENTS.md and CLAUDE.md for Cursor/Claude
```

### CLI MCP Proxy

```bash
quick mcp my-site-name
# Exposes site as MCP server for local AI tools
# Connects to https://my-site-name.quick.shopify.io/api/mcp
```

---

## 5. Tools & Resources

| Resource | URL | Purpose |
|----------|-----|---------|
| Quick Platform | https://quick.shopify.io | Deploy & manage sites |
| Quick Docs | https://quick.shopify.io/docs.html | Official documentation |
| Quick DB Manager | https://db.quick.shopify.io | Visual database browser |
| Local Dev Bridge | https://tools.quick.shopify.io | Hot reload with APIs |
| React Router Guide | https://quick-rr.quick.shopify.io | SPA routing on Quick |
| Zeitung Docs | https://areas-tools-zeitung-docs.quick.shopify.io | Markdown-to-docs sites |
| Example APIs Demo | https://example-apis.quick.shopify.io | API usage examples |
| Slack Channel | #quick | Community support |
| Quick Path (Vault) | https://vault.shopify.io/page/DqSA | Decision framework |

---

## 6. Real-World Quick Sites (Examples)

Sophisticated Quick sites found across Shopify:

| Site | Features Used | Description |
|------|--------------|-------------|
| **deepest-research** | `quick.db` + `quick.ai` + MCP + ES6 modules | Multi-agent research platform |
| **econ-monitor** | `quick.db` + `quick.dw` + `quick.slack` + Charts | Economic data dashboard |
| **data-sidekick** | AI Agent + MCP + BigQuery + Chart.js | AI-powered data analysis |
| **retail-navigator** | `quick.dw` + `quick.auth` + Maps | Retail location data tool |
| **interview-coach** | `quick.ai` + Audio capture + WebRTC | Interview practice tool |
| **mermaid-flow** | Multi-page app + Templates | Diagram creation tool |
| **hackradiorequests** | Real-time + User input | Hack Day music requests |
| **layoffnews** | Web scraping + UI | Market intelligence scraper |
| **productivity-os** | Preact + Tailwind + Quick APIs | Productivity dashboard |
| **partner knowledge-base** | Gmail OAuth + `quick.auth` | Partner resource tool |

---

## 7. Capabilities to Add to hd-tb1

Based on this research, here are the Quick features most relevant to our site (hd-tb1):

### High Impact, Low Effort
1. **`quick.db`** - Persist candidate searches, pipelines, and notes across sessions
2. **`quick.id`** - Auto-identify the recruiter using the tool
3. **`quick.ai` streaming** - Real-time AI responses for candidate analysis
4. **Slack notifications** (`quick.slack`) - Alert hiring managers when candidates match

### High Impact, Medium Effort
5. **MCP + Agents** - Give the AI agent access to Vault (find internal team info, open roles, hiring managers)
6. **ES6 module split** - Break the monolithic index.html into maintainable modules
7. **`quick.fs`** - Upload and store candidate resumes/profiles

### Future Possibilities
8. **`quick.socket`** - Real-time collaboration for sourcing teams
9. **`quick.dw`** - Query BigQuery for hiring analytics data
10. **`quick.auth`** (GitHub OAuth) - Pull candidate GitHub profiles directly
11. **`quick.site`** - Generate per-role candidate landing pages programmatically
12. **`<quick-chatbot>`** - Drop-in AI assistant component for the tool

---

## 8. Key Takeaways

1. **Start simple, evolve gradually.** Begin with a single `index.html`. Split into ES6 modules when you pass ~500 lines. Only add Vite/React if you genuinely need it.

2. **No build step required.** Native ES6 modules + CDN imports work perfectly on Quick. The deepest-research project proves you can have clean architecture without any build tools.

3. **Abstract Quick APIs into classes early.** Wrapping `quick.db` in a `Database` class and AI calls in an `Orchestrator` class pays off immediately in readability and maintainability.

4. **MCP is the superpower.** Connecting agents to Vault MCP gives your Quick site access to all of Shopify's internal knowledge - docs, people, projects, teams. This is what separates a toy from a tool.

5. **`quick.auth` is deeper than documented.** It supports Google, GitHub, and Slack OAuth, giving you direct API access to Gmail, Sheets, BigQuery, GitHub repos, and Slack - all from a static site.

6. **Use `quick serve` for local dev.** Full API parity locally means you can iterate fast without deploying.

7. **The DB Manager is your friend.** https://db.quick.shopify.io/ lets you inspect, edit, and manage your site's data visually.

8. **Quick is "Firebase for Shopifolk."** It's not just static hosting - it's a full serverless platform with database, AI, file storage, real-time, OAuth, and MCP integration.

---

*Last updated: February 2026*
*Source: Local project analysis (deepest-research, interview-coach, mermaid-flow), Vault MCP, Dev MCP (grokt search), Slack (#quick, #hackdays), and hd-tb1 codebase*
