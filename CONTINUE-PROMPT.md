# AI Dashboard v2 — Continuation Prompt

## Context

You are continuing work on the `ai-dashboard-v2` project at `/Users/tpridchenko/ai-dashboard-v2/`.

This is a **multi-agent AI dashboard** built as an MCP app with Skybridge framework, deployed on Alpic. Users log in via Clerk OAuth, then chat with 3 specialized Claude-powered agents (text, code, analysis) through a widget rendered inside Claude/ChatGPT.

### Architecture
- **Framework**: Skybridge (single Express server + React widgets)
- **Auth**: Clerk OAuth (`@clerk/express` + `@clerk/mcp-tools`)
- **Database**: Supabase PostgreSQL
- **AI**: Anthropic Claude API (`@anthropic-ai/sdk`)
- **Deploy**: Alpic (one-click from GitHub)
- **Transport**: MCP protocol over HTTP

### Project Structure
```
ai-dashboard-v2/
├── server/src/
│   ├── index.ts         # Express app: JSON, CORS, Clerk middleware, devtools, MCP, OAuth endpoints. Port 3000.
│   ├── server.ts        # McpServer with `agent-chat` widget. Action-based API: create-conversation, send-message, delete-conversation, list-conversations, load-conversation. Returns structuredContent {agents, conversations, activeConversation}. Auth via extra.authInfo.extra.userId.
│   ├── agents.ts        # 3 agents (text/code/analysis) with system prompts. chatWithAgent() calls Claude API.
│   ├── supabase.ts      # CRUD: createConversation, fetchConversations, deleteConversation, addMessage, fetchMessages. Camel-case formatters.
│   ├── middleware.ts     # MCP HTTP middleware: StreamableHTTPServerTransport on POST /mcp.
│   └── env.ts           # @t3-oss/env-core validation: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, CLERK_SECRET_KEY, CLERK_PUBLISHABLE_KEY, ANTHROPIC_API_KEY.
├── web/src/
│   ├── widgets/
│   │   └── agent-chat.tsx   # Main widget: useToolInfo, useCallTool, useLayout, useWidgetState, useDisplayMode. Two views: home (agents grid + conversation list) and chat (ChatThread). Optimistic updates with mutation counter for race condition prevention.
│   ├── components/
│   │   ├── types.ts         # Interfaces: Agent, Conversation, Message, ActiveConversation. Constants: AGENT_ICONS, AGENT_COLORS. Helper: formatTime().
│   │   ├── AgentCard.tsx    # Agent selection button with icon, name, description, count. data-llm attribute.
│   │   ├── ConversationList.tsx  # List of conversations with color dots, titles, timestamps, delete buttons.
│   │   ├── ChatThread.tsx   # Chat UI: header with back button, messages container, typing indicator, input form with send button.
│   │   └── LoadingScreen.tsx # Spinner with gradient brand text.
│   ├── helpers.ts       # generateHelpers<AppType>() → useToolInfo, useCallTool.
│   └── index.css        # Full CSS: base, container (dark/light), header (gradient), agents grid, conversation list, chat thread, messages (user=blue, assistant=gray), typing indicator, input form, loading screen.
├── supabase/migrations/
│   └── 20260220000000_create_tables.sql  # conversations (id, user_id, agent_id, title, created_at, updated_at) + messages (id, conversation_id, role, content, created_at). RLS enabled. FK cascade delete.
├── .agents/skills/mcp-app-builder/  # Full Skybridge skill docs (SKILL.md + 13 reference files)
├── .claude/skills/mcp-app-builder/  # Same skill docs (Claude format)
├── package.json         # skybridge, @clerk/express, @clerk/mcp-tools, @anthropic-ai/sdk, @supabase/supabase-js, express, react, zod, vite. Scripts: dev, build, start, deploy.
├── alpic.json           # Alpic schema
├── tsconfig.json        # ES2022, react-jsx, bundler, strict
├── tsconfig.server.json # Extends tsconfig, outDir: dist, declaration: true
├── nodemon.json         # Watch server/src
├── .env.example         # SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, CLERK_SECRET_KEY, CLERK_PUBLISHABLE_KEY, ANTHROPIC_API_KEY
├── SPEC.md              # Product spec
├── README.md            # Setup guide
└── CLAUDE.md            # Agent instructions
```

### What's Already Done
All source files are written. Git is initialized. Dependencies are NOT yet installed.

---

## Next Steps — Execute in Order

### Step 1: Install Dependencies
```bash
cd /Users/tpridchenko/ai-dashboard-v2
pnpm install
```
Note: pnpm is at `~/.npm-global/bin/pnpm`. May need `PATH="$HOME/.npm-global/bin:$PATH"` prefix. Use `CI=true` if TTY issues arise.

### Step 2: Set Up Environment
```bash
cp .env.example .env
```
Then fill in:
- **SUPABASE_URL** and **SUPABASE_SERVICE_ROLE_KEY**: Create a Supabase project at supabase.com or use local `supabase start`
- **CLERK_SECRET_KEY** and **CLERK_PUBLISHABLE_KEY**: Create a Clerk app at clerk.com, enable Google and GitHub OAuth providers
- **ANTHROPIC_API_KEY**: Get from console.anthropic.com

### Step 3: Set Up Database
```bash
# Option A: Link to remote Supabase
supabase link --project-ref <your-project-ref>
supabase db push

# Option B: Local Supabase (requires Docker)
supabase start
supabase db push
```

### Step 4: Start Dev Server
```bash
pnpm dev
```
This starts the Skybridge dev server at http://localhost:3000 with:
- MCP endpoint at /mcp
- Devtools UI
- Hot-reload for widgets

### Step 5: Test Locally
1. Open http://localhost:3000 — should see Skybridge devtools
2. Test MCP endpoint: POST to http://localhost:3000/mcp with JSON-RPC

### Step 6: Connect to Claude
```bash
# Expose local server via tunnel
npx ngrok http 3000
# or
npx cloudflared tunnel --url http://localhost:3000
```
Then add `{tunnel-url}/mcp` as a remote MCP server in Claude Desktop or claude.ai settings.

### Step 7: Deploy to Alpic
1. Push to GitHub: `git add -A && git commit -m "Initial commit" && git push`
2. Go to app.alpic.ai → Import repo
3. Set environment variables in Alpic dashboard
4. Deploy

### Step 8: Publish (Optional)
- Submit to ChatGPT App Directory via platform.openai.com/apps
- Submit to Claude Connectors Directory

---

## Known Issues to Watch For

1. **Node.js version**: package.json requires `>=24.13.0`. Check with `node --version`. Current installed is v22 — may need `nvm install 24` or remove the engines field.
2. **pnpm path**: pnpm is at `~/.npm-global/bin/pnpm`, not in default PATH.
3. **Zod version**: Using `zod@^4.3.6` (v4, not v3). Skybridge starter uses this version.
4. **Clerk OAuth**: Requires tunnel (ngrok/cloudflared) for OAuth callback to work with local dev.
5. **Supabase RLS**: Row-level security is enabled but no policies are defined yet. The service role key bypasses RLS, so it works for now, but production should add proper policies.

---

## Reference: Key Skybridge Patterns Used

### Widget Registration (server.ts)
```typescript
server.registerWidget("widget-name", { title, description, annotations, inputSchema }, async (input, extra) => {
  // extra.authInfo?.extra?.userId for auth
  return { structuredContent: {...}, content: [{type: "text", text: "..."}], _meta: {ui: {csp: {...}}} };
});
```

### Widget Frontend (agent-chat.tsx)
```typescript
const { output, isPending } = useToolInfo<"agent-chat">();
const { callToolAsync } = useCallTool("agent-chat");
const { theme } = useLayout();
const [widgetState, setWidgetState] = useWidgetState<State>(initialState);
// callToolAsync({ actions: [...] }) to invoke server
```

### Helpers (helpers.ts)
```typescript
import { generateHelpers } from "skybridge/web";
import type { AppType } from "../../server/src/server";
export const { useToolInfo, useCallTool } = generateHelpers<AppType>();
```
