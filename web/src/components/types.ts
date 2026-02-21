export interface Agent {
  id: string;
  name: string;
  description: string;
  conversationCount: number;
}

export interface Conversation {
  id: string;
  agentId: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface ActiveConversation {
  id: string;
  agentId: string;
  title: string | null;
  messages: Message[];
}

export const AGENT_ICONS: Record<string, string> = {
  text: "T",
  code: "</>",
  analysis: "📊",
};

export const AGENT_COLORS: Record<string, string> = {
  text: "#3b82f6",
  code: "#8b5cf6",
  analysis: "#10b981",
};

export function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
