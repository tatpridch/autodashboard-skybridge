import { useState, useEffect, useRef } from "react";
import { useLayout, useWidgetState, useDisplayMode } from "skybridge/web";
import { useToolInfo, useCallTool } from "../helpers";
import { AgentCard } from "../components/AgentCard";
import { ConversationList } from "../components/ConversationList";
import { ChatThread } from "../components/ChatThread";
import { LoadingScreen } from "../components/LoadingScreen";
import type { Agent, Conversation, ActiveConversation } from "../components/types";
import "../index.css";

type View = "home" | "chat";

export default function AgentChatWidget() {
  const { output, isPending } = useToolInfo<"agent-chat">();
  const { callToolAsync } = useCallTool("agent-chat");
  const { theme } = useLayout();
  const [_displayMode, _setDisplayMode] = useDisplayMode();

  const [widgetState, setWidgetState] = useWidgetState<{
    agents: Agent[];
    conversations: Conversation[];
    activeConversation: ActiveConversation | null;
  }>({ agents: [], conversations: [], activeConversation: null });

  const [view, setView] = useState<View>("home");
  const mutationIdRef = useRef(0);

  // Sync server output → widget state
  useEffect(() => {
    if (!output?.structuredContent) return;
    const sc = output.structuredContent as {
      agents?: Agent[];
      conversations?: Conversation[];
      activeConversation?: ActiveConversation | null;
    };
    setWidgetState((prev) => ({
      agents: sc.agents ?? prev.agents,
      conversations: sc.conversations ?? prev.conversations,
      activeConversation: sc.activeConversation ?? prev.activeConversation,
    }));

    if (sc.activeConversation) {
      setView("chat");
    }
  }, [output]);

  if (isPending && widgetState.agents.length === 0) {
    return <LoadingScreen />;
  }

  async function handleSelectAgent(agentId: string) {
    const id = ++mutationIdRef.current;

    const result = await callToolAsync({
      actions: [{ type: "create-conversation", agentId }],
    });

    if (id !== mutationIdRef.current) return;
    const sc = result?.structuredContent as {
      conversations?: Conversation[];
      activeConversation?: ActiveConversation | null;
    };
    if (sc?.activeConversation) {
      setWidgetState((prev) => ({
        ...prev,
        conversations: sc.conversations ?? prev.conversations,
        activeConversation: sc.activeConversation ?? null,
      }));
      setView("chat");
    }
  }

  async function handleLoadConversation(conversationId: string) {
    const id = ++mutationIdRef.current;

    const result = await callToolAsync({
      actions: [{ type: "load-conversation", conversationId }],
    });

    if (id !== mutationIdRef.current) return;
    const sc = result?.structuredContent as {
      activeConversation?: ActiveConversation | null;
    };
    if (sc?.activeConversation) {
      setWidgetState((prev) => ({
        ...prev,
        activeConversation: sc.activeConversation ?? null,
      }));
      setView("chat");
    }
  }

  async function handleSendMessage(content: string) {
    if (!widgetState.activeConversation) return;
    const convId = widgetState.activeConversation.id;

    const tempMsg = {
      id: `temp-${Date.now()}`,
      conversationId: convId,
      role: "user" as const,
      content,
      createdAt: new Date().toISOString(),
    };
    setWidgetState((prev) => ({
      ...prev,
      activeConversation: prev.activeConversation
        ? {
            ...prev.activeConversation,
            messages: [...prev.activeConversation.messages, tempMsg],
          }
        : null,
    }));

    const id = ++mutationIdRef.current;

    const result = await callToolAsync({
      actions: [{ type: "send-message", conversationId: convId, content }],
    });

    if (id !== mutationIdRef.current) return;
    const sc = result?.structuredContent as {
      conversations?: Conversation[];
      activeConversation?: ActiveConversation | null;
    };
    setWidgetState((prev) => ({
      ...prev,
      conversations: sc?.conversations ?? prev.conversations,
      activeConversation: sc?.activeConversation ?? prev.activeConversation,
    }));
  }

  async function handleDeleteConversation(conversationId: string) {
    setWidgetState((prev) => ({
      ...prev,
      conversations: prev.conversations.filter((c) => c.id !== conversationId),
      activeConversation:
        prev.activeConversation?.id === conversationId
          ? null
          : prev.activeConversation,
    }));

    if (widgetState.activeConversation?.id === conversationId) {
      setView("home");
    }

    await callToolAsync({
      actions: [{ type: "delete-conversation", conversationId }],
    });
  }

  function handleBack() {
    setWidgetState((prev) => ({ ...prev, activeConversation: null }));
    setView("home");
  }

  const isDark = theme === "dark";

  return (
    <div className={`container ${isDark ? "dark" : ""}`}>
      {view === "home" ? (
        <>
          <header className="header">
            <h1 className="title">AI Dashboard</h1>
            <div className="stats">
              {widgetState.agents.map((a) => (
                <span key={a.id} className="stat-badge">
                  {a.name}: {a.conversationCount}
                </span>
              ))}
            </div>
          </header>

          <section className="agents-section">
            <h2 className="section-title">Choose an Agent</h2>
            <div className="agents-grid">
              {widgetState.agents.map((agent) => (
                <AgentCard
                  key={agent.id}
                  agent={agent}
                  onSelect={handleSelectAgent}
                />
              ))}
            </div>
          </section>

          <section className="conversations-section">
            <h2 className="section-title">Recent Conversations</h2>
            <ConversationList
              conversations={widgetState.conversations}
              onSelect={handleLoadConversation}
              onDelete={handleDeleteConversation}
            />
          </section>
        </>
      ) : widgetState.activeConversation ? (
        <ChatThread
          conversation={widgetState.activeConversation}
          isLoading={isPending}
          onSendMessage={handleSendMessage}
          onBack={handleBack}
        />
      ) : (
        <LoadingScreen />
      )}

      <div
        data-llm={`AI Dashboard: ${widgetState.conversations.length} conversations, agents: ${widgetState.agents.map((a) => a.name).join(", ")}`}
      />
    </div>
  );
}
