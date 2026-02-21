-- Conversations
create table conversations (
  id uuid default gen_random_uuid() primary key,
  user_id text not null,
  agent_id text not null check (agent_id in ('text', 'code', 'analysis')),
  title text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_conversations_user on conversations(user_id);
create index idx_conversations_agent on conversations(agent_id);

alter table conversations enable row level security;

-- Messages
create table messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz default now()
);

create index idx_messages_conversation on messages(conversation_id);

alter table messages enable row level security;
