import type { Agent } from "./types";
import { AGENT_COLORS, AGENT_ICONS } from "./types";

interface AgentCardProps {
  agent: Agent;
  onSelect: (agentId: string) => void;
}

export function AgentCard({ agent, onSelect }: AgentCardProps) {
  const color = AGENT_COLORS[agent.id] ?? "#6b7280";
  const icon = AGENT_ICONS[agent.id] ?? "?";

  return (
    <button
      className="agent-card"
      onClick={() => onSelect(agent.id)}
      data-llm={`Agent: ${agent.name} — ${agent.description}`}
      style={{ borderColor: color }}
    >
      <div className="agent-icon" style={{ background: color }}>
        {icon}
      </div>
      <div className="agent-info">
        <div className="agent-name">{agent.name}</div>
        <div className="agent-desc">{agent.description}</div>
        {agent.conversationCount > 0 && (
          <div className="agent-count">
            {agent.conversationCount} conversation{agent.conversationCount !== 1 ? "s" : ""}
          </div>
        )}
      </div>
    </button>
  );
}
