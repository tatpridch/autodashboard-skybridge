import type { Conversation } from "./types";
import { AGENT_COLORS, formatTime } from "./types";

interface ConversationListProps {
  conversations: Conversation[];
  activeId?: string;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ConversationList({
  conversations,
  activeId,
  onSelect,
  onDelete,
}: ConversationListProps) {
  if (conversations.length === 0) {
    return <div className="empty-state">No conversations yet. Pick an agent to start.</div>;
  }

  return (
    <div className="conversation-list">
      {conversations.map((c) => (
        <div
          key={c.id}
          className={`conversation-item ${c.id === activeId ? "active" : ""}`}
          onClick={() => onSelect(c.id)}
          data-llm={`Conversation: ${c.title ?? c.agentId} (${c.agentId})`}
        >
          <div
            className="conversation-dot"
            style={{ background: AGENT_COLORS[c.agentId] ?? "#6b7280" }}
          />
          <div className="conversation-info">
            <div className="conversation-title">
              {c.title ?? `${c.agentId} chat`}
            </div>
            <div className="conversation-meta">{formatTime(c.updatedAt)}</div>
          </div>
          <button
            className="delete-btn"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(c.id);
            }}
            title="Delete conversation"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
