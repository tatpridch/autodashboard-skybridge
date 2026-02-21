import { useState } from "react";
import type { ActiveConversation } from "./types";
import { AGENT_COLORS } from "./types";

interface ChatThreadProps {
  conversation: ActiveConversation;
  isLoading: boolean;
  onSendMessage: (content: string) => void;
  onBack: () => void;
}

export function ChatThread({
  conversation,
  isLoading,
  onSendMessage,
  onBack,
}: ChatThreadProps) {
  const [input, setInput] = useState("");
  const color = AGENT_COLORS[conversation.agentId] ?? "#6b7280";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const content = input.trim();
    if (!content || isLoading) return;
    setInput("");
    onSendMessage(content);
  }

  return (
    <div className="chat-thread">
      <div className="chat-header">
        <button className="back-btn" onClick={onBack}>
          ←
        </button>
        <div className="chat-header-dot" style={{ background: color }} />
        <span className="chat-header-title">
          {conversation.title ?? `${conversation.agentId} chat`}
        </span>
      </div>

      <div className="messages-container">
        {conversation.messages.length === 0 && (
          <div className="empty-state">Send a message to start the conversation.</div>
        )}
        {conversation.messages.map((msg) => (
          <div
            key={msg.id}
            className={`message ${msg.role}`}
            data-llm={`${msg.role}: ${msg.content.slice(0, 100)}`}
          >
            <div className="message-bubble">
              <div className="message-content">{msg.content}</div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="message assistant">
            <div className="message-bubble">
              <div className="typing-indicator">
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>
        )}
      </div>

      <form className="chat-input-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Message ${conversation.agentId} assistant...`}
          className="chat-input"
          disabled={isLoading}
        />
        <button
          type="submit"
          className="send-btn"
          disabled={isLoading || !input.trim()}
          style={{ background: color }}
        >
          Send
        </button>
      </form>
    </div>
  );
}
