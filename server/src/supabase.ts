import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";

export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

// ── Conversations ──

export async function createConversation(userId: string, agentId: string, title?: string) {
  const { data, error } = await supabase
    .from("conversations")
    .insert({ user_id: userId, agent_id: agentId, title: title || null })
    .select()
    .single();

  if (error) throw error;
  return formatConversation(data);
}

export async function fetchConversations(userId: string) {
  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) throw error;
  return (data || []).map(formatConversation);
}

export async function deleteConversation(userId: string, conversationId: string) {
  // Messages cascade-delete via FK
  const { error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", userId);

  if (error) throw error;
}

// ── Messages ──

export async function addMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string
) {
  const { data, error } = await supabase
    .from("messages")
    .insert({ conversation_id: conversationId, role, content })
    .select()
    .single();

  if (error) throw error;

  // Touch conversation updated_at
  await supabase
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId);

  return formatMessage(data);
}

export async function fetchMessages(conversationId: string) {
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data || []).map(formatMessage);
}

// ── Formatters ──

function formatConversation(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    agentId: row.agent_id as string,
    title: row.title as string | null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function formatMessage(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    conversationId: row.conversation_id as string,
    role: row.role as string,
    content: row.content as string,
    createdAt: row.created_at as string,
  };
}
