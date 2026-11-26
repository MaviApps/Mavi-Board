import React, { useEffect, useState } from 'react';
import { AttendanceView } from './components/AttendanceView';
import { ChatView } from './components/ChatView';
import { DocumentsView } from './components/DocumentsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HolidaysView } from './components/HolidaysView';
import { LeaveView } from './components/LeaveView';
import { OverviewView } from './components/OverviewView';
import { PerformanceView } from './components/PerformanceView';
import { SalesView } from './components/SalesView';
import { SignInScreen } from './components/SignInScreen';
import { SyllabusView } from './components/SyllabusView';
import { TeamView } from './components/TeamView';
import { WorkspaceShell } from './components/WorkspaceShell';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { MINI_GUARDIAN_IMAGE } from './lib/themes';
import { ActiveTab } from './types/workspace';

function MaviWorkspaceApp() {
  const { authReady, user, needsEmailVerification, accessDeniedReason, settings } = useWorkspace();
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');

  useEffect(() => {
    if (
      settings.businessType === 'small_business' &&
      (activeTab === 'syllabus' || activeTab === 'performance')
    ) {
      setActiveTab('overview');
    }
  }, [settings.businessType, activeTab]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#090E1A] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <img
            src={settings.logoUrl || MINI_GUARDIAN_IMAGE}
            alt={settings.brandName}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
          />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Initializing {settings.brandName}...
          </p>
        </div>
      </div>
    );
  }

  if (!user || needsEmailVerification || accessDeniedReason) {
    return <SignInScreen />;
  }

  return (
    <WorkspaceShell activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'overview' && <OverviewView onNavigate={setActiveTab} />}
      {activeTab === 'attendance' && <AttendanceView />}
      {activeTab === 'leave' && <LeaveView />}
      {activeTab === 'documents' && <DocumentsView />}
      {activeTab === 'syllabus' && settings.businessType === 'educational_institute' && <SyllabusView />}
      {activeTab === 'holidays' && <HolidaysView />}
      {activeTab === 'performance' && settings.businessType === 'educational_institute' && <PerformanceView />}
      {activeTab === 'sales' && <SalesView />}
      {activeTab === 'chat' && <ChatView />}
      {activeTab === 'team' && <TeamView onNavigate={setActiveTab} />}
    </WorkspaceShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <MaviWorkspaceApp />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
