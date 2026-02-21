# AI Dashboard — Multi-Agent Assistant

## Value Proposition

**Problem**: Users need quick access to specialized AI capabilities (text writing, code help, data analysis) through a single conversational interface.

**User**: Knowledge workers, developers, analysts who interact with AI assistants daily.

**Core Actions**: Chat with specialized agents, view conversation history, switch between agents.

## Why LLM

**Conversational Win**: Natural language interaction — "write me a formal email", "explain this code", "analyze this CSV".

**LLM Contributions**: Intent routing (detect which agent to use), context-aware responses, multi-turn conversations.

**LLM Gaps**: Persistent storage (Supabase for conversations/messages), authentication (Clerk OAuth), agent routing logic.

## UI Overview

**First View**: Agent selector — three cards (Text, Code, Analysis) showing agent name and description.

**Key Interactions**:
- Select an agent to start a conversation
- Type messages and receive streamed AI responses
- View conversation history
- Switch between agents mid-session

**End State**: A conversation thread with user messages and AI responses, persisted across sessions.

## Product Context

- **Database**: Supabase PostgreSQL — stores conversations, messages per user
- **Auth**: Clerk OAuth — Google/GitHub login, user isolation
- **AI**: Anthropic Claude API — powers all three agents with specialized system prompts
- **Transport**: MCP protocol via Skybridge — widgets render in Claude/ChatGPT

## UX Flows

### 1. Chat with Agent (widget: `agent-chat`)
- User selects agent type or continues existing conversation
- Types a message → agent responds with streamed text
- Messages are persisted to Supabase
- Widget shows conversation thread with agent selector

### 2. Text Agent Tools
- `generate-text`: Generate text with tone/length controls
- `summarize`: Condense text to bullets or paragraph
- `rewrite`: Rewrite with style adjustments

### 3. Code Agent Tools
- `generate-code`: Generate code from description
- `explain-code`: Explain code line by line
- `review-code`: Review for bugs, style, performance

### 4. Analysis Agent Tools
- `analyze-data`: Analyze CSV/JSON data
- `chart-data`: Transform data to chart-ready JSON
- `query-data`: Natural language questions about datasets
