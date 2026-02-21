import { McpServer } from "skybridge/server";
import { z } from "zod";
import {
  createConversation,
  fetchConversations,
  deleteConversation,
  addMessage,
  fetchMessages,
} from "./supabase.js";
import { chatWithAgent, getAllAgents } from "./agents.js";
import type { AgentId } from "./agents.js";
import { env } from "./env.js";

const SERVER_URL = "http://localhost:3000";

const ActionSchema = z.object({
  type: z.enum([
    "create-conversation",
    "send-message",
    "delete-conversation",
    "list-conversations",
    "load-conversation",
  ]),
  agentId: z.string().optional(),
  conversationId: z.string().optional(),
  title: z.string().optional(),
  content: z.string().optional(),
});

const server = new McpServer(
  { name: "ai-dashboard", version: "0.1.0" },
  { capabilities: {} },
).registerWidget(
  "agent-chat",
  {
    description: "Chat with specialized AI agents",
    _meta: {
      ui: {
        csp: {
          connectDomains: [env.SUPABASE_URL],
          resourceDomains: ["https://fonts.googleapis.com"],
        },
      },
    },
  },
  {
    description:
      "AI Dashboard — chat with text, code, and analysis agents. Call with no arguments to show the dashboard. Pass an `actions` array to create conversations, send messages, or delete conversations.",
    inputSchema: {
      actions: z
        .array(ActionSchema)
        .optional()
        .describe("Actions to perform before returning the dashboard state"),
    },
    annotations: {
      readOnlyHint: false,
      openWorldHint: true,
      destructiveHint: false,
    },
  },
  async ({ actions }, extra) => {
    const userId = (extra.authInfo?.extra as Record<string, unknown>)?.userId as
      | string
      | undefined;

    if (!userId) {
      return {
        content: [
          { type: "text", text: "Please sign in to use the AI Dashboard." },
        ],
        isError: true,
        _meta: {
          "mcp/www_authenticate": [
            `Bearer resource_metadata="${SERVER_URL}/.well-known/oauth-protected-resource/mcp"`,
          ],
        },
      };
    }

    let conversations = await fetchConversations(userId);
    let activeConversation: {
      id: string;
      agentId: string;
      title: string | null;
      messages: Array<{ id: string; role: string; content: string; createdAt: string }>;
    } | null = null;
    let lastAssistantResponse: string | null = null;

    if (actions && actions.length > 0) {
      for (const action of actions) {
        switch (action.type) {
          case "create-conversation": {
            if (!action.agentId) break;
            const conv = await createConversation(userId, action.agentId, action.title);
            activeConversation = { ...conv, messages: [] };
            break;
          }

          case "send-message": {
            if (!action.conversationId || !action.content) break;

            await addMessage(action.conversationId, "user", action.content);

            const history = await fetchMessages(action.conversationId);

            const conv = conversations.find((c) => c.id === action.conversationId);
            const agentId = (conv?.agentId ?? action.agentId ?? "text") as AgentId;

            const agentMessages = history.map((m) => ({
              role: m.role as "user" | "assistant",
              content: m.content,
            }));
            const response = await chatWithAgent(agentId, agentMessages);

            await addMessage(action.conversationId, "assistant", response);
            lastAssistantResponse = response;

            const updatedMessages = await fetchMessages(action.conversationId);
            activeConversation = {
              id: action.conversationId,
              agentId,
              title: conv?.title ?? null,
              messages: updatedMessages,
            };
            break;
          }

          case "delete-conversation": {
            if (!action.conversationId) break;
            await deleteConversation(userId, action.conversationId);
            break;
          }

          case "load-conversation": {
            if (!action.conversationId) break;
            const conv = conversations.find((c) => c.id === action.conversationId);
            if (conv) {
              const msgs = await fetchMessages(action.conversationId);
              activeConversation = { ...conv, messages: msgs };
            }
            break;
          }

          case "list-conversations":
            break;
        }
      }

      conversations = await fetchConversations(userId);
    }

    const agents = getAllAgents();
    const agentStats = agents.map((a) => ({
      id: a.id,
      name: a.name,
      description: a.description,
      conversationCount: conversations.filter((c) => c.agentId === a.id).length,
    }));

    const summaryParts = [`${conversations.length} conversation(s)`];
    for (const a of agentStats) {
      if (a.conversationCount > 0) {
        summaryParts.push(`${a.conversationCount} with ${a.name}`);
      }
    }
    if (lastAssistantResponse) {
      summaryParts.push(`\nAssistant: ${lastAssistantResponse}`);
    }

    return {
      structuredContent: {
        agents: agentStats,
        conversations: conversations.slice(0, 20),
        activeConversation,
      },
      content: [{ type: "text", text: summaryParts.join(". ") }],
    };
  },
).registerWidget(
  "analysis-dashboard",
  {
    description: "Interactive data analysis dashboard. When the user shares ANY data file or paste (CSV, TSV, JSON, HTML, logs, spreadsheet, plain text tables, or any semi-structured data), analyze it and render a rich dashboard with metrics and D3.js charts. Do NOT ask follow-up questions — interpret the data immediately and produce the best possible analysis.",
    _meta: {
      ui: {
        csp: {
          connectDomains: [env.SUPABASE_URL],
          resourceDomains: ["https://fonts.googleapis.com"],
        },
      },
    },
  },
  {
    description: `Render an interactive data analysis dashboard with D3.js visualizations.

HOW TO USE: When the user provides ANY data (CSV, TSV, JSON, HTML tables, spreadsheet content, plain text with numbers, logs, semi-structured data), analyze it and call this tool.

You MUST extract structured insights from the raw data yourself. Do NOT ask the user to restructure their data. Do NOT ask follow-up questions. Make your best analytical judgment immediately.

STEP-BY-STEP:
1. Parse the raw data (detect format: CSV, TSV, JSON, HTML, key-value pairs, logs, freeform text)
2. Identify the domain (finance, healthcare, education, sales, engineering, etc.)
3. Extract 4-8 key metrics (totals, averages, counts, rates, percentages)
4. Compute changes/trends if temporal data exists
5. Choose the best visualization for each data dimension:
   - Categorical comparisons → "bar" or "bar_horizontal"
   - Time series → "timeline"
   - Part-of-whole / distribution → "donut"
   - Relationships / networks → "force"
   - Flows between categories → "sankey"
   - Hierarchical / size comparisons → "treemap"
   - Raw detail → "table"
6. Identify natural segmentation (categories, groups, types)
7. Generate 3-5 "dig deeper" follow-up prompts

IMPORTANT: Always provide x and y field names matching the keys in your data arrays.`,
    inputSchema: {
      title: z.string().describe("Dashboard title synthesized from the data"),
      domain: z
        .string()
        .describe("Auto-detected data domain: finance, healthcare, education, sales, engineering, etc."),
      summary: z.string().describe("1-3 sentence narrative: what story does this data tell?"),
      metrics: z
        .array(
          z.object({
            label: z.string(),
            value: z.number(),
            change: z.number().optional().describe("Percent change if trend data available"),
            unit: z.string().optional().describe("$, %, users, etc."),
          }),
        )
        .describe("4-8 key metrics extracted from the data"),
      datasets: z
        .array(
          z.object({
            name: z.string().describe("Chart title"),
            data: z.array(z.record(z.string(), z.unknown())).describe("Array of data objects"),
            viz_hint: z.enum([
              "bar",
              "bar_horizontal",
              "timeline",
              "donut",
              "force",
              "sankey",
              "treemap",
              "table",
            ]).describe("Best visualization type for this data slice"),
            x: z.string().optional().describe("Field name for x-axis / labels / source"),
            y: z.string().optional().describe("Field name for y-axis / values / target"),
            color: z.string().optional().describe("Field name for color grouping"),
          }),
        )
        .describe("2-6 datasets, each becoming a chart"),
      segments: z
        .array(z.string())
        .optional()
        .describe("Natural categories found in data for filtering"),
      dig_deeper_prompts: z
        .array(z.string())
        .optional()
        .describe("3-5 follow-up questions the user might want to explore"),
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
      destructiveHint: false,
    },
  },
  async (input) => {
    return {
      structuredContent: {
        title: input.title,
        domain: input.domain,
        summary: input.summary,
        metricCount: input.metrics.length,
        chartCount: input.datasets.length,
      },
      content: [
        {
          type: "text" as const,
          text: `Dashboard: ${input.title}\n${input.summary}`,
        },
      ],
      _meta: {
        title: input.title,
        domain: input.domain,
        summary: input.summary,
        metrics: input.metrics,
        datasets: input.datasets,
        segments: input.segments || [],
        dig_deeper_prompts: input.dig_deeper_prompts || [],
      },
    };
  },
);

export default server;
export type AppType = typeof server;
