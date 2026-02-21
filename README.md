# AI Dashboard v2

> Built during a hackathon (Feb 2025). Based on the [claude-hacknight-starter](https://github.com/anthropics/claude-hacknight-starter) template by Anthropic and the [Skybridge](https://github.com/alpic-ai/skybridge) MCP framework by Alpic.

Multi-agent AI dashboard with interactive D3.js data analysis — an MCP app that runs inside Claude, ChatGPT, or any MCP-compatible client. Drop any data file, get instant visualizations.

## What it does

1. **Drop a file** — CSV, Excel, JSON, HTML, TSV, logs, or any semi-structured data
2. **AI analyzes** — Claude parses the data, identifies patterns, computes metrics
3. **Dashboard renders** — Interactive D3.js charts, animated counters, filter pills
4. **Dig deeper** — Click suggested prompts to explore further
5. **Share** — Generate a shareable snapshot URL

## Architecture

- **Server**: Express + Skybridge MCP server with two widgets
- **Frontend**: React widgets rendered inside Claude/ChatGPT via Skybridge iframes
- **Auth**: Clerk OAuth (Google/GitHub)
- **Database**: Supabase PostgreSQL (conversations + messages)
- **AI**: Anthropic Claude API (3 specialized agents)
- **Visualizations**: D3.js (bar, timeline, donut, force graph, sankey, treemap)
- **File parsing**: Client-side parsing of CSV, XLSX, JSON, HTML, TSV, XML, logs via `xlsx` + DOMParser

## Widgets

| Widget | Description |
|--------|-------------|
| **agent-chat** | Chat with 3 AI agents (text, code, data analyst) with conversation history |
| **analysis-dashboard** | Drag & drop data files → interactive D3.js dashboard with metrics and charts |

## Agents

| Agent | Description |
|-------|-------------|
| **Text Assistant** | Generate, summarize, and rewrite text |
| **Code Assistant** | Generate, explain, and review code |
| **Data Analyst** | Analyze any data format, extract metrics, choose visualizations, tell the story |

## D3.js Charts

- **Bar Chart** — Vertical/horizontal with animated entry and hover glow
- **Timeline** — Animated line drawing with area fill and event dots
- **Donut Chart** — Arc tween animation with center total
- **Force Graph** — Draggable nodes, zoom, collision detection
- **Sankey Diagram** — Gradient flow links between categories
- **Treemap** — Zoomable cells with proportional sizing

## Snapshot Sharing

`POST /api/snapshots` creates a static HTML snapshot with a 7-day TTL. Shareable via `/s/<slug>`. Auto-cleanup runs hourly.

## Prerequisites

- Node.js v20+
- pnpm
- [Clerk](https://clerk.com) account
- [Supabase](https://supabase.com) project
- [Anthropic](https://console.anthropic.com) API key

## Setup

```bash
# Install dependencies
pnpm install

# Configure environment
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, CLERK keys, ANTHROPIC_API_KEY

# Set up database
supabase link
supabase db push

# Start dev server
pnpm dev
```

Open http://localhost:3000 for the Skybridge DevTools UI.

## Connect to Claude/ChatGPT

```bash
# Expose local server via tunnel
ngrok http 3000
```

Add `{tunnel-url}/mcp` as a remote MCP server in Claude or ChatGPT settings.

## Deploy

```bash
pnpm deploy  # Deploy to Alpic
```

Or push to GitHub and import at [app.alpic.ai](https://app.alpic.ai).

## Project Structure

```
├── server/src/
│   ├── index.ts         # Express app + Clerk OAuth + MCP + snapshot routes
│   ├── server.ts        # McpServer with agent-chat + analysis-dashboard widgets
│   ├── agents.ts        # Claude API integration (3 agents with system prompts)
│   ├── snapshots.ts     # Filesystem snapshot CRUD with TTL
│   ├── supabase.ts      # Database operations
│   ├── middleware.ts     # MCP HTTP transport middleware
│   └── env.ts           # Environment validation
├── web/src/
│   ├── widgets/
│   │   ├── agent-chat.tsx           # Chat widget
│   │   └── analysis-dashboard.tsx   # Data analysis widget with drag & drop
│   ├── components/
│   │   ├── analysis/                # Dashboard components
│   │   │   ├── DropZone.tsx         # Drag & drop file upload
│   │   │   ├── HeroSection.tsx      # Animated counters + title
│   │   │   ├── MetricCards.tsx      # Key metrics grid
│   │   │   ├── ChartGrid.tsx       # Chart dispatcher by viz_hint
│   │   │   ├── FilterBar.tsx       # Segment filter pills
│   │   │   ├── ActionBar.tsx       # Dig deeper + share + fullscreen
│   │   │   ├── file-parser.ts      # Multi-format file parser
│   │   │   └── analysis-dashboard.css
│   │   ├── d3/                      # D3.js chart components
│   │   │   ├── BarChart.tsx
│   │   │   ├── TimelineChart.tsx
│   │   │   ├── DonutChart.tsx
│   │   │   ├── ForceGraph.tsx
│   │   │   ├── SankeyDiagram.tsx
│   │   │   └── TreemapChart.tsx
│   │   ├── AgentCard.tsx
│   │   ├── ConversationList.tsx
│   │   ├── ChatThread.tsx
│   │   └── LoadingScreen.tsx
│   ├── helpers.ts       # Type-safe Skybridge hooks
│   └── index.css        # Agent-chat widget styles
├── supabase/migrations/ # Database schema
└── SPEC.md              # Product specification
```

## Credits

- **Skybridge MCP framework** by [Alpic](https://github.com/alpic-ai/skybridge) — widget rendering, MCP transport, dev tools
- **claude-hacknight-starter** template by [Anthropic](https://github.com/anthropics) — project scaffolding and patterns
- **Clerk** — OAuth authentication
- **D3.js** — data visualizations
- **d3-sankey** — Sankey diagram layout

## License

Hackathon project. Built on top of open-source tools and templates listed above.
