import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  BellRing,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  CheckCheck,
  Clock,
  FileText,
  Globe2,
  Hash,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Send,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { BASE_CURRENCIES } from '../lib/currency';
import { MINI_GUARDIAN_IMAGE } from '../lib/themes';
import { ActiveTab, BaseCurrency } from '../types/workspace';

interface WorkspaceShellProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  children: React.ReactNode;
}

const ALL_NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  eduOnly?: boolean;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'attendance', label: 'Attendance', icon: Clock },
  { id: 'leave', label: 'Leave Requests', icon: CalendarCheck },
  { id: 'documents', label: 'Staff Docs', icon: FileText },
  { id: 'syllabus', label: 'Syllabus', icon: BookOpen, eduOnly: true },
  { id: 'holidays', label: 'Holidays', icon: CalendarDays },
  { id: 'performance', label: 'Performance', icon: BarChart3, eduOnly: true },
  { id: 'sales', label: 'Business Sales', icon: Globe2 },
  { id: 'chat', label: 'Team Chat', icon: MessageSquare },
  { id: 'team', label: 'Teams & Access', icon: Users },
];

export function WorkspaceShell({ activeTab, setActiveTab, children }: WorkspaceShellProps) {
  const {
    user,
    profile,
    isManager,
    isDarkMode,
    toggleDarkMode,
    logoutUser,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    pushPermission,
    requestPushPermission,
    toastAlert,
    dismissToast,
    baseCurrency,
    setBaseCurrency,
    leaveRequests,
    attendance,
    teams,
    chatMessages,
    sendChatMessage,
    settings,
  } = useWorkspace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [chatBoxOpen, setChatBoxOpen] = useState(false);
  const [chatChannelId, setChatChannelId] = useState('general');
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const navItems = useMemo(() => {
    if (settings.businessType === 'small_business') {
      return ALL_NAV_ITEMS.filter((item) => !item.eduOnly);
    }
    return ALL_NAV_ITEMS;
  }, [settings.businessType]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const pendingLeaveCount = useMemo(
    () => leaveRequests.filter((l) => l.status === 'pending').length,
    [leaveRequests]
  );

  const activeClockedInCount = useMemo(
    () => attendance.filter((a) => !a.logoutTime).length,
    [attendance]
  );

  const currentTabLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Overview';

  const activeChatChannel = useMemo(() => {
    if (chatChannelId === 'general') return { id: 'general', name: 'General Team' };
    const found = teams.find((t) => t.id === chatChannelId);
    return found ? { id: found.id, name: found.name } : { id: 'general', name: 'General Team' };
  }, [chatChannelId, teams]);

  const boxMessages = useMemo(
    () =>
      chatMessages
        .filter((m) => m.channelId === activeChatChannel.id)
        .slice(0, 30)
        .reverse(),
    [chatMessages, activeChatChannel.id]
  );

  useEffect(() => {
    if (chatBoxOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatBoxOpen, boxMessages.length]);

  const handleQuickChatSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    await sendChatMessage(activeChatChannel.id, activeChatChannel.name, chatInput);
    setChatInput('');
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090E1A] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800 z-30">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <img
            src={settings.logoUrl || MINI_GUARDIAN_IMAGE}
            alt={settings.brandName}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <span className="font-display font-semibold text-base tracking-tight whitespace-nowrap truncate">
            {settings.brandName}
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-brand text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                </span>
                {item.id === 'leave' && pendingLeaveCount > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active ? 'text-white/90' : 'text-brand'
                    }`}
                  >
                    {pendingLeaveCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Mini Guardian Watch Widget */}
        {settings.showMiniGuardian && (
          <div className="mx-3 mb-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center gap-3">
            <img
              src={MINI_GUARDIAN_IMAGE}
              alt="Mini watching workspace"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-lg object-cover object-top border border-emerald-500/40 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-display font-semibold text-slate-900 dark:text-white">
                Mini Watching
              </p>
              <p className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 truncate">
                {activeClockedInCount} active · {pendingLeaveCount} pending
              </p>
            </div>
          </div>
        )}

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3 min-w-0">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={profile?.displayName || 'User avatar'}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-brand flex items-center justify-center font-semibold text-sm shrink-0">
                {(profile?.displayName || 'M').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                {profile?.displayName || user?.displayName || 'Workspace Member'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {isManager ? 'Admin' : profile?.role === 'student' ? 'Student' : 'Staff'} ·{' '}
                {profile?.department || 'Operations'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logoutUser}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0F172A] h-full flex flex-col border-r border-slate-200 dark:border-slate-800 z-10">
            <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={settings.logoUrl || MINI_GUARDIAN_IMAGE}
                  alt={settings.brandName}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                />
                <span className="font-display font-semibold text-sm truncate">
                  {settings.brandName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-brand text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'leave' && pendingLeaveCount > 0 && (
                      <span className="text-xs font-mono tabular-nums">{pendingLeaveCount}</span>
                    )}
                  </button>
                );
              })}
            </nav>

            {settings.showMiniGuardian && (
              <div className="mx-3 mb-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center gap-3">
                <img
                  src={MINI_GUARDIAN_IMAGE}
                  alt="Mini watching workspace"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover object-top border border-emerald-500/40 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-display font-semibold">Mini Watching</p>
                  <p className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {activeClockedInCount} active · {pendingLeaveCount} pending
                  </p>
                </div>
              </div>
            )}

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Signed in as <strong className="text-slate-900 dark:text-slate-100">{profile?.displayName}</strong>
              </div>
              <button
                type="button"
                onClick={logoutUser}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-14 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500 whitespace-nowrap truncate max-w-[160px]">
                {settings.brandName}
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
              <span className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {currentTabLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label className="sr-only" htmlFor="base-currency-select">
              Base reporting currency
            </label>
            <select
              id="base-currency-select"
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value as BaseCurrency)}
              title="Base reporting currency"
              className="h-9 px-2.5 text-xs font-mono font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {BASE_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  Base: {c}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setNotifDrawerOpen((prev) => !prev)}
              aria-label="Open notifications"
              className="relative h-9 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="text-xs font-mono font-semibold tabular-nums text-brand">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {toastAlert && (
          <div className="mx-4 lg:mx-8 mt-4 p-3.5 bg-white dark:bg-[#0F172A] border border-brand/40 rounded-lg flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <BellRing className="w-4 h-4 text-brand mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {toastAlert.title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {toastAlert.message}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Real-time Notifications Drawer */}
      {notifDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setNotifDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-full max-w-md bg-white dark:bg-[#0F172A] h-full border-l border-slate-200 dark:border-slate-800 flex flex-col z-10">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                  Real-Time Notifications
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {unreadCount} unread · Browser push{' '}
                  {pushPermission === 'granted' ? 'enabled' : pushPermission === 'denied' ? 'blocked' : 'off'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifDrawerOpen(false)}
                aria-label="Close notifications drawer"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900/50">
              {pushPermission !== 'granted' && pushPermission !== 'unsupported' ? (
                <button
                  type="button"
                  onClick={requestPushPermission}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline cursor-pointer"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  Enable Browser Push Alerts
                </button>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Live Firestore Stream Active
                </span>
              )}

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No notifications yet. Activity from leave approvals, holidays, documents, and sales appears here in real time.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 transition-colors ${
                      n.isRead ? 'opacity-75' : 'bg-[#0F4C81]/[0.04] dark:bg-sky-500/[0.06]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {n.title}
                      </p>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => markNotificationRead(n.id)}
                          className="text-xs font-medium text-brand hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {n.message}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-2">
                      {n.actorName} · {n.type.replace('_', ' ')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Floating Quick Team Chat Box (hidden on full chat tab) */}
      {activeTab !== 'chat' && (
        <div className="fixed bottom-4 right-4 z-40">
          {chatBoxOpen ? (
            <div className="w-[calc(100vw-2rem)] sm:w-88 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl flex flex-col overflow-hidden h-[420px]">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-brand text-white">
                <div className="flex items-center gap-2 min-w-0">
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-display font-semibold truncate">
                    Team Chat · #{activeChatChannel.name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setChatBoxOpen(false);
                      setActiveTab('chat');
                    }}
                    className="text-[11px] text-white/90 hover:underline cursor-pointer"
                  >
                    Full View
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatBoxOpen(false)}
                    aria-label="Minimize team chat box"
                    className="p-1 text-white/80 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {teams.length > 0 && (
                <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center gap-2">
                  <Hash className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <select
                    value={activeChatChannel.id}
                    onChange={(e) => setChatChannelId(e.target.value)}
                    aria-label="Select chat channel"
                    className="flex-1 text-xs bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="general">General Team</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {boxMessages.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                    Start a conversation with your team.
                  </p>
                ) : (
                  boxMessages.map((m) => {
                    const isMine = m.senderId === user?.uid;
                    return (
                      <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                        <span className="text-[10px] text-slate-400 mb-0.5">{m.senderName}</span>
                        <div
                          className={`max-w-[85%] px-3 py-1.5 rounded-lg text-xs leading-relaxed break-words ${
                            isMine
                              ? 'bg-brand text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {m.text}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <form
                onSubmit={handleQuickChatSend}
                className="p-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
              >
                <input
                  type="text"
                  maxLength={1000}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Write to team..."
                  className="flex-1 h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  aria-label="Send message"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-brand text-white cursor-pointer disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setChatBoxOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white shadow-lg text-xs font-medium cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Team Chat</span>
              {chatMessages.length > 0 && (
                <span className="font-mono tabular-nums text-white/90">
                  ({chatMessages.length})
                </span>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
