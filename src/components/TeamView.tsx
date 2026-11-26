import React, { useEffect, useState } from 'react';
import {
  BellRing,
  Building2,
  CheckCircle2,
  Download,
  FileCode2,
  FolderPlus,
  Globe2,
  GraduationCap,
  KeyRound,
  Package,
  Palette,
  Plus,
  Rocket,
  RotateCcw,
  Shield,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  downloadTextFile,
  generateClientDeployGuide,
  generateClientEnvFile,
  generateClientFirestoreRules,
  sanitizeWorkspaceSlug,
} from '../lib/clientPackageBuilder';
import { exportMaviProductBrochurePdf } from '../lib/exportUtils';
import { BOOTSTRAPPED_MANAGER_EMAIL, IS_CLIENT_DEPLOYMENT } from '../lib/firebase';
import { MINI_GUARDIAN_IMAGE, THEME_PRESETS } from '../lib/themes';
import { ActiveTab, BusinessType, ThemePreset, UserProfile, UserRole } from '../types/workspace';

interface TeamViewProps {
  onNavigate?: (tab: ActiveTab) => void;
}

export function TeamView({ onNavigate }: TeamViewProps) {
  const {
    user,
    users,
    teams,
    profile,
    isManager,
    settings,
    authorizedEmails,
    updateWorkspaceSettings,
    addAuthorizedEmail,
    removeAuthorizedEmail,
    createTeam,
    deleteTeam,
    assignMemberToTeam,
    updateMemberRoleAndDept,
    pushPermission,
    requestPushPermission,
  } = useWorkspace();

  const isBootstrappedOwner =
    !IS_CLIENT_DEPLOYMENT && user?.email?.toLowerCase() === BOOTSTRAPPED_MANAGER_EMAIL;

  // Client Vercel deployment package builder state (owner-only)
  const [pkgAdminEmail, setPkgAdminEmail] = useState('');
  const [pkgBrandName, setPkgBrandName] = useState('');
  const [pkgWorkspaceId, setPkgWorkspaceId] = useState('client-hq');
  const [pkgBusinessType, setPkgBusinessType] = useState<BusinessType>('small_business');
  const [pkgThemePreset, setPkgThemePreset] = useState<ThemePreset>('emerald_commerce');
  const [pkgProjectId, setPkgProjectId] = useState('');
  const [pkgShowMini, setPkgShowMini] = useState(true);

  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [roleInput, setRoleInput] = useState<UserRole>('staff');
  const [deptInput, setDeptInput] = useState('Operations');
  const [memberTeamInput, setMemberTeamInput] = useState('');

  const [brandName, setBrandName] = useState(settings.brandName);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [adminEmailInput, setAdminEmailInput] = useState(settings.adminEmail);
  const [savingBrand, setSavingBrand] = useState(false);

  // Create Team form
  const [teamNameInput, setTeamNameInput] = useState('');
  const [teamDeptInput, setTeamDeptInput] = useState('Operations');
  const [teamDescInput, setTeamDescInput] = useState('');
  const [teamManagerUid, setTeamManagerUid] = useState(profile?.uid || user?.uid || '');
  const [creatingTeam, setCreatingTeam] = useState(false);

  // Quick assign existing user inside a team card
  const [quickAssignByTeam, setQuickAssignByTeam] = useState<Record<string, string>>({});

  // Authorize email form
  const [authEmailInput, setAuthEmailInput] = useState('');
  const [authNameInput, setAuthNameInput] = useState('');
  const [authRoleInput, setAuthRoleInput] = useState<UserRole>('staff');
  const [authDeptInput, setAuthDeptInput] = useState('Operations');
  const [authTeamId, setAuthTeamId] = useState('');

  useEffect(() => {
    setBrandName(settings.brandName);
    setLogoUrl(settings.logoUrl);
    setAdminEmailInput(settings.adminEmail);
  }, [settings.brandName, settings.logoUrl, settings.adminEmail]);

  useEffect(() => {
    if (!teamManagerUid && (profile?.uid || user?.uid)) {
      setTeamManagerUid(profile?.uid || user?.uid || '');
    }
  }, [profile?.uid, user?.uid, teamManagerUid]);

  const startEdit = (member: UserProfile) => {
    setEditingMemberId(member.id);
    setRoleInput(member.role);
    setDeptInput(member.department);
    setMemberTeamInput(member.teamId || '');
  };

  const saveEdit = async (member: UserProfile) => {
    await updateMemberRoleAndDept(member, roleInput, deptInput);
    const chosenTeam = teams.find((t) => t.id === memberTeamInput) || null;
    if ((member.teamId || '') !== (chosenTeam?.id || '')) {
      await assignMemberToTeam(member, chosenTeam);
    }
    setEditingMemberId(null);
  };

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/png', 0.85);
        setLogoUrl(compressed);
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isManager) return;
    setSavingBrand(true);
    try {
      await updateWorkspaceSettings({
        brandName,
        logoUrl,
        adminEmail: adminEmailInput,
      });
    } finally {
      setSavingBrand(false);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isManager || teamNameInput.trim().length < 2) return;
    setCreatingTeam(true);
    try {
      const chosenMgr = users.find((u) => u.uid === teamManagerUid);
      const mgrId = chosenMgr?.uid || user?.uid || '';
      const mgrName = chosenMgr?.displayName || profile?.displayName || user?.displayName || 'Manager';
      const mgrEmail = mgrId === user?.uid ? (user?.email || '') : '';
      await createTeam({
        name: teamNameInput,
        department: teamDeptInput || 'Operations',
        description: teamDescInput,
        managerId: mgrId,
        managerName: mgrName,
        managerEmail: mgrEmail,
      });
      setTeamNameInput('');
      setTeamDescInput('');
    } finally {
      setCreatingTeam(false);
    }
  };

  const handleQuickAssignMember = async (teamId: string) => {
    const targetUid = quickAssignByTeam[teamId];
    const team = teams.find((t) => t.id === teamId);
    const member = users.find((u) => u.uid === targetUid);
    if (!team || !member) return;
    await assignMemberToTeam(member, team);
    setQuickAssignByTeam((prev) => ({ ...prev, [teamId]: '' }));
  };

  const handleAddAuthorizedEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmailInput.trim()) return;
    const chosenTeam = teams.find((t) => t.id === authTeamId);
    await addAuthorizedEmail({
      email: authEmailInput,
      displayName: authNameInput || authEmailInput.split('@')[0],
      assignedRole: authRoleInput,
      department: authDeptInput || chosenTeam?.department || 'Operations',
      teamId: chosenTeam?.id || '',
      teamName: chosenTeam?.name || '',
      managerId: chosenTeam?.managerId || '',
      managerName: chosenTeam?.managerName || '',
    });
    setAuthEmailInput('');
    setAuthNameInput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
            Teams, Branding & Authorized Access
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Create teams under managers, assign members, customize branding & themes, and authorize login IDs
          </p>
        </div>

        {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
          <button
            type="button"
            onClick={requestPushPermission}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer shrink-0"
          >
            <BellRing className="w-3.5 h-3.5" />
            Enable Browser Push Notifications
          </button>
        )}
      </div>

      {/* Team Creation & Member Assignment (Managers) */}
      {isManager && (
        <section className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-start gap-3">
            <FolderPlus className="w-5 h-5 text-brand mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                Create a Team & Assign Members
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Every team has an assigned Manager who sees attendance for all employees in that team and approves their leave requests.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateTeam} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Team Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={teamNameInput}
                onChange={(e) => setTeamNameInput(e.target.value)}
                placeholder="e.g. Sales Operations"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Department
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={teamDeptInput}
                onChange={(e) => setTeamDeptInput(e.target.value)}
                placeholder="Operations"
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Team Manager
              </label>
              <select
                value={teamManagerUid}
                onChange={(e) => setTeamManagerUid(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                {users.length === 0 ? (
                  <option value={user?.uid || ''}>{profile?.displayName || 'Current Admin'}</option>
                ) : (
                  users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} ({u.role})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Description (Optional)
              </label>
              <input
                type="text"
                maxLength={300}
                value={teamDescInput}
                onChange={(e) => setTeamDescInput(e.target.value)}
                placeholder="Scope or shift focus..."
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            <div className="sm:col-span-1">
              <button
                type="submit"
                disabled={creatingTeam}
                className="w-full h-10 inline-flex items-center justify-center text-white bg-brand rounded-lg cursor-pointer disabled:opacity-50"
                aria-label="Create team"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {teams.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
              {teams.map((team) => {
                const teamMembers = users.filter((u) => u.teamId === team.id);
                const unassignedOrOther = users.filter((u) => u.teamId !== team.id);
                return (
                  <div
                    key={team.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-white">
                          {team.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {team.department} · Manager: <strong className="text-slate-800 dark:text-slate-200">{team.managerName}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteTeam(team.id)}
                        aria-label={`Delete team ${team.name}`}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {team.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">{team.description}</p>
                    )}

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                        Members ({teamMembers.length})
                      </p>
                      {teamMembers.length === 0 ? (
                        <p className="text-xs text-slate-400">No members assigned yet.</p>
                      ) : (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                          {teamMembers.map((m) => (
                            <span key={m.uid} className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                              <span>{m.displayName}</span>
                              <button
                                type="button"
                                onClick={() => assignMemberToTeam(m, null)}
                                title={`Remove ${m.displayName} from ${team.name}`}
                                className="text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {unassignedOrOther.length > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        <select
                          value={quickAssignByTeam[team.id] || ''}
                          onChange={(e) =>
                            setQuickAssignByTeam((prev) => ({ ...prev, [team.id]: e.target.value }))
                          }
                          className="flex-1 h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="">Add existing member to team...</option>
                          {unassignedOrOther.map((u) => (
                            <option key={u.uid} value={u.uid}>
                              {u.displayName} ({u.department})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleQuickAssignMember(team.id)}
                          disabled={!quickAssignByTeam[team.id]}
                          className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer disabled:opacity-40"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Add
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Owner-Only Commercial Sales Kit (Never exposed to client deployments) */}
      {isBootstrappedOwner && (
        <section className="bg-slate-900 text-white border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                <Rocket className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-display font-semibold">
                  Mavi Owner Launch & Client Rollout Tools
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Visible only to the platform owner ({BOOTSTRAPPED_MANAGER_EMAIL}). Client deployments hide all commercial package details.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => exportMaviProductBrochurePdf(settings.brandName)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export Mavi Product Sheet
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('sales')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                >
                  <Globe2 className="w-3.5 h-3.5" />
                  Bill Client License
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            <button
              type="button"
              onClick={() =>
                updateWorkspaceSettings({
                  brandName: 'Mavi Workspace',
                  logoUrl: MINI_GUARDIAN_IMAGE,
                  showMiniGuardian: true,
                  businessType: 'educational_institute',
                  themePreset: 'mavi_guardian',
                })
              }
              className="p-3.5 rounded-lg border border-slate-700/80 bg-slate-800/50 hover:bg-slate-800 text-left transition-colors cursor-pointer"
            >
              <p className="text-xs font-semibold text-emerald-400">Apply Mavi Official Preset</p>
              <p className="text-[11px] text-slate-300 mt-1">
                Mavi branding, Mini Guardian watching, Mavi Guardian theme & full academic + ops suite.
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                updateWorkspaceSettings({
                  brandName: 'Mavi Business Suite',
                  businessType: 'small_business',
                  themePreset: 'emerald_commerce',
                })
              }
              className="p-3.5 rounded-lg border border-slate-700/80 bg-slate-800/50 hover:bg-slate-800 text-left transition-colors cursor-pointer"
            >
              <p className="text-xs font-semibold text-sky-400">Switch to Small Business Mode</p>
              <p className="text-[11px] text-slate-300 mt-1">
                Hides Syllabus & Performance; activates Emerald Commerce theme for business rollouts.
              </p>
            </button>

            <div className="p-3.5 rounded-lg border border-slate-700/80 bg-slate-800/30 space-y-1.5">
              <p className="text-xs font-semibold text-white">Client Deployment Isolation</p>
              <p className="text-[11px] text-slate-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                Zero Mavi sales/pricing details on client sign-in
              </p>
              <p className="text-[11px] text-slate-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                Env-driven Vercel isolation (`VITE_CLIENT_DEPLOYMENT=true`)
              </p>
            </div>
          </div>

          {/* Client Vercel Deployment Package Builder */}
          <div className="pt-4 border-t border-slate-800 space-y-4">
            <div className="flex items-start gap-3">
              <Package className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-display font-semibold text-white">
                  Package for Vercel Deployment (Different Email ID)
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Generate isolated <code className="font-mono text-emerald-300">.env.vercel</code>, customized{' '}
                  <code className="font-mono text-emerald-300">firestore.rules</code>, and a deployment checklist for any target email ID and Vercel account.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Target Admin Email ID
                </label>
                <input
                  type="email"
                  value={pkgAdminEmail}
                  onChange={(e) => setPkgAdminEmail(e.target.value)}
                  placeholder="admin@clientdomain.com"
                  className="w-full h-9 px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Client Brand Name
                </label>
                <input
                  type="text"
                  value={pkgBrandName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPkgBrandName(val);
                    if (val.trim()) setPkgWorkspaceId(sanitizeWorkspaceSlug(val));
                  }}
                  placeholder="Acme Operations"
                  className="w-full h-9 px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Workspace Slug
                </label>
                <input
                  type="text"
                  value={pkgWorkspaceId}
                  onChange={(e) => setPkgWorkspaceId(e.target.value)}
                  placeholder="acme-hq"
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Edition Mode
                </label>
                <select
                  value={pkgBusinessType}
                  onChange={(e) => {
                    const mode = e.target.value as BusinessType;
                    setPkgBusinessType(mode);
                    setPkgThemePreset(mode === 'small_business' ? 'emerald_commerce' : 'mavi_guardian');
                  }}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
                >
                  <option value="small_business">Small Business (No Syllabus)</option>
                  <option value="educational_institute">Educational Institute</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Firebase Project ID (Optional)
                </label>
                <input
                  type="text"
                  value={pkgProjectId}
                  onChange={(e) => setPkgProjectId(e.target.value)}
                  placeholder="client-firebase-id"
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pkgShowMini}
                  onChange={(e) => setPkgShowMini(e.target.checked)}
                  className="w-3.5 h-3.5 accent-emerald-500 cursor-pointer"
                />
                Include Mini Guardian watching widget by default
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!pkgAdminEmail.includes('@')}
                  onClick={() => {
                    const slug = sanitizeWorkspaceSlug(pkgWorkspaceId || pkgBrandName || 'client-hq');
                    downloadTextFile(
                      `${slug}.env.vercel`,
                      generateClientEnvFile({
                        brandName: pkgBrandName || 'Client Workspace',
                        adminEmail: pkgAdminEmail,
                        workspaceId: slug,
                        businessType: pkgBusinessType,
                        themePreset: pkgThemePreset,
                        showMiniGuardian: pkgShowMini,
                        firebaseProjectId: pkgProjectId,
                      })
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .env.vercel
                </button>

                <button
                  type="button"
                  disabled={!pkgAdminEmail.includes('@')}
                  onClick={() => {
                    const slug = sanitizeWorkspaceSlug(pkgWorkspaceId || pkgBrandName || 'client-hq');
                    downloadTextFile(
                      `${slug}-firestore.rules`,
                      generateClientFirestoreRules({
                        brandName: pkgBrandName || 'Client Workspace',
                        adminEmail: pkgAdminEmail,
                        workspaceId: slug,
                        businessType: pkgBusinessType,
                        themePreset: pkgThemePreset,
                        showMiniGuardian: pkgShowMini,
                        firebaseProjectId: pkgProjectId,
                      })
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white cursor-pointer disabled:opacity-40"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  Download firestore.rules
                </button>

                <button
                  type="button"
                  disabled={!pkgAdminEmail.includes('@')}
                  onClick={() => {
                    const slug = sanitizeWorkspaceSlug(pkgWorkspaceId || pkgBrandName || 'client-hq');
                    downloadTextFile(
                      `${slug}-VERCEL_DEPLOY.md`,
                      generateClientDeployGuide({
                        brandName: pkgBrandName || 'Client Workspace',
                        adminEmail: pkgAdminEmail,
                        workspaceId: slug,
                        businessType: pkgBusinessType,
                        themePreset: pkgThemePreset,
                        showMiniGuardian: pkgShowMini,
                        firebaseProjectId: pkgProjectId,
                      }),
                      'text/markdown;charset=utf-8'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white cursor-pointer disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Deploy Guide
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Admin White-Label, Business Mode & Theme Controls */}
      {isManager && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Branding & Logo Card */}
          <form
            onSubmit={handleSaveBranding}
            className="lg:col-span-6 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-display font-semibold">Organization Logo & Identity</h2>
              <button
                type="button"
                onClick={() => {
                  setLogoUrl(MINI_GUARDIAN_IMAGE);
                  setBrandName('Mavi Workspace');
                }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Logo
              </button>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={logoUrl || MINI_GUARDIAN_IMAGE}
                alt="Organization logo preview"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
              <div className="space-y-2 flex-1 min-w-0">
                <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Logo (PNG/JPG/SVG)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFileUpload}
                    className="sr-only"
                  />
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Automatically resized for instant organization branding.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Organization Brand Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Logo URL (or Uploaded Image Data)
                </label>
                <input
                  type="text"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="/assets/aistudio/..."
                  className="w-full h-10 px-3 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Primary Workspace Admin Email
                </label>
                <input
                  type="email"
                  required
                  maxLength={120}
                  value={adminEmailInput}
                  onChange={(e) => setAdminEmailInput(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>

              <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                <div>
                  <p className="text-sm font-medium">Keep Mini Watching</p>
                  <p className="text-xs text-slate-500">Show Mini Guardian live monitor in sidebar & overview</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showMiniGuardian}
                  onChange={(e) => updateWorkspaceSettings({ showMiniGuardian: e.target.checked })}
                  className="w-4 h-4 accent-[var(--mavi-primary)] cursor-pointer"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingBrand}
                className="px-4 py-2 text-xs font-medium text-white bg-brand rounded-lg cursor-pointer disabled:opacity-50"
              >
                {savingBrand ? 'Saving...' : 'Save Branding & Logo'}
              </button>
            </div>
          </form>

          {/* Business Mode & Theme Selector */}
          <section className="lg:col-span-6 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-display font-semibold">
                Business Model & Adaptive Theme
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Small-scale businesses hide Syllabus & Student Performance automatically; Educational Institutes enable all academic modules.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => updateWorkspaceSettings({ businessType: 'educational_institute' })}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  settings.businessType === 'educational_institute'
                    ? 'border-brand bg-slate-50 dark:bg-slate-800/70'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <GraduationCap className="w-5 h-5 text-brand mb-2" />
                <p className="text-sm font-semibold">Educational Institute</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Includes Syllabus, Student Performance, Attendance, Docs & Tuition Sales.
                </p>
              </button>

              <button
                type="button"
                onClick={() => updateWorkspaceSettings({ businessType: 'small_business' })}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  settings.businessType === 'small_business'
                    ? 'border-brand bg-slate-50 dark:bg-slate-800/70'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <Building2 className="w-5 h-5 text-brand mb-2" />
                <p className="text-sm font-semibold">Small Scale Business</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Streamlined for Attendance, Leave, SOP Docs, Holidays & Multi-Currency Sales (No Syllabus).
                </p>
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                <Palette className="w-3.5 h-3.5" />
                <span>Theme Preset</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.keys(THEME_PRESETS) as ThemePreset[]).map((presetKey) => {
                  const preset = THEME_PRESETS[presetKey];
                  const active = settings.themePreset === presetKey;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => updateWorkspaceSettings({ themePreset: preset.id })}
                      className={`p-3 rounded-lg border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                        active
                          ? 'border-brand bg-slate-50 dark:bg-slate-800/80'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-md shrink-0 border border-black/10"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{preset.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{preset.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Authorized Email Allowlist */}
          <section className="lg:col-span-12 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <KeyRound className="w-5 h-5 text-brand mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-base font-display font-semibold">
                    Invite & Authorize Email IDs (Zoho Mail, Google & Custom Domains)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Pre-assign role, department, and team so employees automatically join under their Manager on sign-in.
                  </p>
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={settings.restrictToAuthorizedEmails}
                  onChange={(e) =>
                    updateWorkspaceSettings({ restrictToAuthorizedEmails: e.target.checked })
                  }
                  className="w-4 h-4 accent-[var(--mavi-primary)] cursor-pointer"
                />
                <span className="text-xs font-medium">
                  Enforce Authorized IDs Only
                </span>
              </label>
            </div>

            <form
              onSubmit={handleAddAuthorizedEmail}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Authorized Email ID
                </label>
                <input
                  type="email"
                  required
                  value={authEmailInput}
                  onChange={(e) => setAuthEmailInput(e.target.value)}
                  placeholder="staff@company.com"
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Member Name
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={authNameInput}
                  onChange={(e) => setAuthNameInput(e.target.value)}
                  placeholder="Full Name"
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Assigned Role
                </label>
                <select
                  value={authRoleInput}
                  onChange={(e) => setAuthRoleInput(e.target.value as UserRole)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                >
                  <option value="staff">Staff</option>
                  <option value="student">Student</option>
                  <option value="manager">Manager / Admin</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Assign to Team
                </label>
                <select
                  value={authTeamId}
                  onChange={(e) => setAuthTeamId(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                >
                  <option value="">Unassigned</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={authDeptInput}
                  onChange={(e) => setAuthDeptInput(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div className="sm:col-span-1">
                <button
                  type="submit"
                  className="w-full h-10 inline-flex items-center justify-center text-white bg-brand rounded-lg cursor-pointer"
                  aria-label="Authorize email"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </form>

            {authorizedEmails.length > 0 && (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                {authorizedEmails.map((entry) => (
                  <div key={entry.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {entry.displayName}{' '}
                        <span className="font-mono text-xs text-slate-500">({entry.email})</span>
                      </p>
                      <p className="text-xs text-slate-500 capitalize">
                        {entry.assignedRole} · {entry.department}
                        {entry.teamName ? ` · Team: ${entry.teamName}` : ''}
                        {entry.managerName ? ` · Manager: ${entry.managerName}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAuthorizedEmail(entry.id)}
                      aria-label={`Revoke ${entry.email}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Member Directory */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-brand" />
            <h2 className="text-sm font-display font-semibold">
              Registered Workspace Members ({users.length})
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Your Role: <strong className="capitalize text-slate-900 dark:text-slate-100">{profile?.role || 'staff'}</strong>
            {profile?.teamName ? ` · Team: ${profile.teamName}` : ''}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Team & Manager</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-right">Governance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {users.map((member) => {
                const isEditing = editingMemberId === member.id;
                return (
                  <tr key={member.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                      {member.displayName}
                      {member.uid === profile?.uid && (
                        <span className="ml-2 text-xs text-brand">(You)</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">{member.memberCode}</td>
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <input
                          type="text"
                          maxLength={60}
                          value={deptInput}
                          onChange={(e) => setDeptInput(e.target.value)}
                          className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                        />
                      ) : (
                        <span className="text-slate-600 dark:text-slate-300">{member.department}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <select
                          value={memberTeamInput}
                          onChange={(e) => setMemberTeamInput(e.target.value)}
                          className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                        >
                          <option value="">No Team</option>
                          {teams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.managerName})
                            </option>
                          ))}
                        </select>
                      ) : member.teamName ? (
                        <div>
                          <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                            {member.teamName}
                          </p>
                          {member.managerName && (
                            <p className="text-[11px] text-slate-500">
                              Mgr: {member.managerName}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <select
                          value={roleInput}
                          onChange={(e) => setRoleInput(e.target.value as UserRole)}
                          className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                        >
                          <option value="manager">Manager / Admin</option>
                          <option value="staff">Staff</option>
                          <option value="student">Student</option>
                        </select>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium capitalize text-slate-700 dark:text-slate-200">
                          {member.role === 'manager' && (
                            <Shield className="w-3.5 h-3.5 text-brand" />
                          )}
                          {member.role === 'manager' ? 'Manager / Admin' : member.role}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {isManager && (
                        isEditing ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => saveEdit(member)}
                              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingMemberId(null)}
                              className="text-xs text-slate-500 hover:underline cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEdit(member)}
                            className="text-xs font-medium text-brand hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
