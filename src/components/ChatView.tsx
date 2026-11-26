import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Hash, MessageSquare, Send, Trash2, Users } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

function formatMessageTime(ts: unknown): string {
  if (!ts) return 'Sending...';
  if (typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    const d = (ts as { toDate: () => Date }).toDate();
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  return 'Live';
}

export function ChatView() {
  const {
    user,
    profile,
    isManager,
    teams,
    users,
    chatMessages,
    sendChatMessage,
    deleteChatMessage,
  } = useWorkspace();

  const [activeChannelId, setActiveChannelId] = useState<string>('general');
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const channels = useMemo(() => {
    const list: { id: string; name: string; subtitle: string }[] = [
      { id: 'general', name: 'General Team', subtitle: 'All workspace members & managers' },
    ];
    for (const t of teams) {
      list.push({
        id: t.id,
        name: t.name,
        subtitle: `${t.department} · Mgr: ${t.managerName}`,
      });
    }
    return list;
  }, [teams]);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) || channels[0],
    [channels, activeChannelId]
  );

  // chatMessages comes sorted newest-first from context; reverse to chronological oldest->newest
  const channelMessages = useMemo(() => {
    return chatMessages
      .filter((m) => m.channelId === activeChannel.id)
      .slice()
      .reverse();
  }, [chatMessages, activeChannel.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [channelMessages.length, activeChannel.id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim() || sending) return;
    setSending(true);
    try {
      await sendChatMessage(activeChannel.id, activeChannel.name, draftText);
      setDraftText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
            Team Chat
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time messaging across # General Team and individual team channels
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Users className="w-4 h-4 text-brand" />
          <span>{users.length} workspace member(s)</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[540px]">
        {/* Channels Sidebar */}
        <aside className="lg:col-span-4 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Channels ({channels.length})
            </h2>
            {profile?.teamName && (
              <span className="text-[11px] text-brand font-medium">
                Your Team: {profile.teamName}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            {channels.map((ch) => {
              const active = ch.id === activeChannel.id;
              const count = chatMessages.filter((m) => m.channelId === ch.id).length;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChannelId(ch.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand text-white border-brand'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium truncate">
                      <Hash className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{ch.name}</span>
                    </span>
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        active ? 'text-white/90' : 'text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] mt-0.5 truncate ${
                      active ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {ch.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Channel Thread */}
        <section className="lg:col-span-8 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden h-[560px]">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <MessageSquare className="w-4 h-4 text-brand shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-white truncate">
                  # {activeChannel.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {activeChannel.subtitle}
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 shrink-0">
              Real-Time Sync
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {channelMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-sm text-slate-500 dark:text-slate-400 px-6">
                <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-700 mb-2" />
                <p>No messages in #{activeChannel.name} yet.</p>
                <p className="text-xs mt-1">Send the first update to notify your team in real time.</p>
              </div>
            ) : (
              channelMessages.map((msg) => {
                const isMine = msg.senderId === user?.uid;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {msg.senderName}
                      </span>
                      <span className="capitalize">
                        {msg.senderRole} · {msg.senderDepartment}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                      {(isMine || isManager) && (
                        <button
                          type="button"
                          onClick={() => deleteChatMessage(msg.id)}
                          aria-label="Delete message"
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <div
                      className={`max-w-[82%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                        isMine
                          ? 'bg-brand text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 flex items-center gap-2.5"
          >
            <input
              type="text"
              maxLength={1000}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder={`Message #${activeChannel.name}...`}
              className="flex-1 h-10 px-3.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            <button
              type="submit"
              disabled={!draftText.trim() || sending}
              className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
