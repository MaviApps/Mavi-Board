import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_MANAGER_EMAIL,
  DEFAULT_BRAND_NAME,
  DEFAULT_BUSINESS_TYPE,
  DEFAULT_SHOW_MINI_GUARDIAN,
  DEFAULT_THEME_PRESET,
  OperationType,
  WORKSPACE_ID,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  BLUEPRINT_LIMITS,
  calculateDaysInclusive,
  clampNumber,
  computeMinutesBetween,
  currentClockTime,
  emailToDocId,
  sanitizeDate,
  sanitizeId,
  sanitizeString,
  todayIsoDate,
} from '../lib/validation';
import {
  FxRatesMap,
  computeRateToBase,
  fetchLiveFxRates,
  getDefaultRatesFromUSD,
} from '../lib/currency';
import { seedInitialWorkspaceData } from '../lib/seedData';
import { MINI_GUARDIAN_IMAGE, applyThemePreset } from '../lib/themes';
import {
  AttendanceRecord,
  AttendanceStatus,
  AuthorizedEmail,
  BaseCurrency,
  BusinessType,
  ChatMessage,
  DocumentCategory,
  DocumentStatus,
  Holiday,
  HolidayAudience,
  HolidayCategory,
  LeaveRequest,
  LeaveStatus,
  LeaveType,
  MemberType,
  NotificationEvent,
  NotificationType,
  PaymentMethod,
  PaymentStatus,
  PerformanceStatus,
  SalesCategory,
  SalesTransaction,
  StaffDocument,
  StudentPerformance,
  SupportedCurrency,
  SyllabusModule,
  SyllabusStatus,
  Team,
  ThemePreset,
  UserProfile,
  UserRole,
  WorkspaceSettings,
} from '../types/workspace';

const DEFAULT_SETTINGS: WorkspaceSettings = {
  id: WORKSPACE_ID,
  workspaceId: WORKSPACE_ID,
  brandName: DEFAULT_BRAND_NAME,
  logoUrl: MINI_GUARDIAN_IMAGE,
  showMiniGuardian: DEFAULT_SHOW_MINI_GUARDIAN,
  businessType: DEFAULT_BUSINESS_TYPE,
  themePreset: DEFAULT_THEME_PRESET,
  restrictToAuthorizedEmails: false,
  adminEmail: BOOTSTRAPPED_MANAGER_EMAIL,
  updatedBy: 'system',
};

interface WorkspaceContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isManager: boolean;
  needsEmailVerification: boolean;
  accessDeniedReason: string | null;
  isDarkMode: boolean;
  toggleDarkMode: () => void;

  // Auth actions
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  logoutUser: () => Promise<void>;
  authError: string | null;
  authNotice: string | null;

  // Branding, teams & tenant configuration
  settings: WorkspaceSettings;
  authorizedEmails: AuthorizedEmail[];
  teams: Team[];
  updateWorkspaceSettings: (partial: Partial<Omit<WorkspaceSettings, 'id' | 'workspaceId' | 'updatedBy' | 'updatedAt'>>) => Promise<void>;
  addAuthorizedEmail: (input: {
    email: string;
    displayName: string;
    assignedRole: UserRole;
    department: string;
    teamId?: string;
    teamName?: string;
    managerId?: string;
    managerName?: string;
  }) => Promise<void>;
  removeAuthorizedEmail: (entryId: string) => Promise<void>;
  createTeam: (input: {
    name: string;
    department: string;
    description: string;
    managerId: string;
    managerName: string;
    managerEmail: string;
  }) => Promise<void>;
  deleteTeam: (teamId: string) => Promise<void>;
  assignMemberToTeam: (targetUser: UserProfile, team: Team | null) => Promise<void>;

  // Data collections
  users: UserProfile[];
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  documents: StaffDocument[];
  syllabusModules: SyllabusModule[];
  holidays: Holiday[];
  performanceRecords: StudentPerformance[];
  salesTransactions: SalesTransaction[];
  notifications: NotificationEvent[];
  chatMessages: ChatMessage[];
  loadingData: boolean;

  // Multi-currency FX
  baseCurrency: BaseCurrency;
  setBaseCurrency: (currency: BaseCurrency) => void;
  fxRatesFromUSD: FxRatesMap;
  fxSource: 'live' | 'fallback';
  fxUpdatedAt: string;
  refreshFxRates: () => Promise<void>;

  // Push notifications
  pushPermission: NotificationPermission | 'unsupported';
  requestPushPermission: () => Promise<void>;
  toastAlert: { id: string; title: string; message: string } | null;
  dismissToast: () => void;

  // Mutations
  populateSampleData: () => Promise<void>;
  clockIn: (memberType: MemberType, department: string, status: AttendanceStatus, notes: string) => Promise<void>;
  clockOut: (record: AttendanceRecord) => Promise<void>;
  addAttendanceEntry: (input: {
    userId?: string;
    userName: string;
    memberType: MemberType;
    department: string;
    date: string;
    loginTime: string;
    logoutTime: string;
    status: AttendanceStatus;
    notes: string;
    teamId?: string;
    teamName?: string;
    managerId?: string;
  }) => Promise<void>;
  deleteAttendanceEntry: (id: string) => Promise<void>;

  submitLeaveRequest: (input: {
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
  }) => Promise<void>;
  decideLeaveRequest: (req: LeaveRequest, status: Exclude<LeaveStatus, 'pending'>, reviewNote: string) => Promise<void>;
  deleteLeaveRequest: (id: string) => Promise<void>;

  saveDocument: (input: {
    id?: string;
    title: string;
    category: DocumentCategory;
    department: string;
    content: string;
    version: string;
    status: DocumentStatus;
  }) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;

  saveSyllabusModule: (input: {
    id?: string;
    courseCode: string;
    courseTitle: string;
    moduleTitle: string;
    instructorName: string;
    department: string;
    term: string;
    totalUnits: number;
    completedUnits: number;
    targetDate: string;
    description: string;
    status: SyllabusStatus;
  }) => Promise<void>;
  updateSyllabusUnits: (mod: SyllabusModule, delta: number) => Promise<void>;
  deleteSyllabusModule: (id: string) => Promise<void>;

  saveHoliday: (input: {
    id?: string;
    title: string;
    date: string;
    endDate: string;
    category: HolidayCategory;
    appliesTo: HolidayAudience;
    notes: string;
  }) => Promise<void>;
  deleteHoliday: (id: string) => Promise<void>;

  savePerformanceRecord: (input: {
    id?: string;
    studentName: string;
    studentCode: string;
    cohort: string;
    subject: string;
    term: string;
    attendanceRate: number;
    assessmentScore: number;
    projectScore: number;
    overallGrade: string;
    status: PerformanceStatus;
    remarks: string;
  }) => Promise<void>;
  deletePerformanceRecord: (id: string) => Promise<void>;

  saveSalesTransaction: (input: {
    id?: string;
    invoiceNumber: string;
    clientName: string;
    clientCountry: string;
    itemDescription: string;
    category: SalesCategory;
    quantity: number;
    unitPrice: number;
    currency: SupportedCurrency;
    customFxRate?: number;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    transactionDate: string;
  }) => Promise<void>;
  updateSalesStatus: (tx: SalesTransaction, paymentStatus: PaymentStatus) => Promise<void>;
  deleteSalesTransaction: (id: string) => Promise<void>;

  updateMemberRoleAndDept: (targetUser: UserProfile, role: UserRole, department: string) => Promise<void>;
  markNotificationRead: (notifId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  sendChatMessage: (channelId: string, channelName: string, text: string) => Promise<void>;
  deleteChatMessage: (messageId: string) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [accessDeniedReason, setAccessDeniedReason] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('mavi-theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_SETTINGS);
  const [authorizedEmails, setAuthorizedEmails] = useState<AuthorizedEmail[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [documents, setDocuments] = useState<StaffDocument[]>([]);
  const [syllabusModules, setSyllabusModules] = useState<SyllabusModule[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [performanceRecords, setPerformanceRecords] = useState<StudentPerformance[]>([]);
  const [salesTransactions, setSalesTransactions] = useState<SalesTransaction[]>([]);
  const [notifications, setNotifications] = useState<NotificationEvent[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [baseCurrency, setBaseCurrencyState] = useState<BaseCurrency>(() => {
    try {
      const saved = localStorage.getItem('mavi-base-currency') as BaseCurrency | null;
      return saved && ['USD', 'EUR', 'GBP', 'TRY'].includes(saved) ? saved : 'USD';
    } catch {
      return 'USD';
    }
  });
  const [fxRatesFromUSD, setFxRatesFromUSD] = useState<FxRatesMap>(getDefaultRatesFromUSD);
  const [fxSource, setFxSource] = useState<'live' | 'fallback'>('fallback');
  const [fxUpdatedAt, setFxUpdatedAt] = useState<string>('Reference Rates');

  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [toastAlert, setToastAlert] = useState<{ id: string; title: string; message: string } | null>(null);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const initialNotifLoadedRef = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('mavi-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('mavi-theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    applyThemePreset(settings.themePreset);
  }, [settings.themePreset]);

  const toggleDarkMode = useCallback(() => {
    setIsDarkMode((prev) => !prev);
  }, []);

  const setBaseCurrency = useCallback((currency: BaseCurrency) => {
    setBaseCurrencyState(currency);
    try {
      localStorage.setItem('mavi-base-currency', currency);
    } catch {
      // Ignore storage error
    }
  }, []);

  const refreshFxRates = useCallback(async () => {
    const result = await fetchLiveFxRates();
    setFxRatesFromUSD(result.ratesFromUSD);
    setFxSource(result.source);
    setFxUpdatedAt(result.updatedAt);
  }, []);

  useEffect(() => {
    void refreshFxRates();
  }, [refreshFxRates]);

  const requestPushPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushPermission('unsupported');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setPushPermission(perm);
      if (perm === 'granted') {
        new Notification(`${settings.brandName} Notifications Enabled`, {
          body: 'You will receive real-time alerts for leave approvals, holidays, and sales.',
        });
      }
    } catch {
      // Ignore permission rejection
    }
  }, [settings.brandName]);

  const dismissToast = useCallback(() => {
    setToastAlert(null);
  }, []);

  // Auth listener, verification check, allowlist gate & profile bootstrap
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setNeedsEmailVerification(false);
      setAccessDeniedReason(null);

      if (!firebaseUser) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      if (!firebaseUser.emailVerified) {
        setNeedsEmailVerification(true);
        setProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        // Load workspace settings first to check authorization mode
        let currentSettings = DEFAULT_SETTINGS;
        try {
          const settingsSnap = await getDoc(doc(db, 'workspaceSettings', WORKSPACE_ID));
          if (settingsSnap.exists()) {
            currentSettings = { id: settingsSnap.id, ...(settingsSnap.data() as Omit<WorkspaceSettings, 'id'>) };
            setSettings(currentSettings);
          }
        } catch {
          // Use defaults if settings doc does not exist yet
        }

        const normalizedEmail = (firebaseUser.email || '').trim().toLowerCase();
        const isBootstrapped = normalizedEmail === BOOTSTRAPPED_MANAGER_EMAIL;

        // Check authorized email entry if present
        let preAssignedRole: UserRole | null = null;
        let preAssignedDept: string | null = null;
        let preAssignedName: string | null = null;
        let preAssignedTeamId: string | null = null;
        let preAssignedTeamName: string | null = null;
        let preAssignedManagerId: string | null = null;
        let preAssignedManagerName: string | null = null;

        if (normalizedEmail) {
          try {
            const authDocSnap = await getDoc(doc(db, 'authorizedEmails', emailToDocId(normalizedEmail)));
            if (authDocSnap.exists()) {
              const authEntry = authDocSnap.data() as Omit<AuthorizedEmail, 'id'>;
              preAssignedRole = authEntry.assignedRole;
              preAssignedDept = authEntry.department;
              preAssignedName = authEntry.displayName;
              preAssignedTeamId = authEntry.teamId || null;
              preAssignedTeamName = authEntry.teamName || null;
              preAssignedManagerId = authEntry.managerId || null;
              preAssignedManagerName = authEntry.managerName || null;
            } else if (
              currentSettings.restrictToAuthorizedEmails &&
              !isBootstrapped &&
              normalizedEmail !== currentSettings.adminEmail.toLowerCase()
            ) {
              setAccessDeniedReason(
                `Access is restricted to authorized organization emails. Ask your administrator (${currentSettings.adminEmail}) to authorize ${normalizedEmail}.`
              );
              setProfile(null);
              setAuthReady(true);
              return;
            }
          } catch {
            if (
              currentSettings.restrictToAuthorizedEmails &&
              !isBootstrapped &&
              normalizedEmail !== currentSettings.adminEmail.toLowerCase()
            ) {
              setAccessDeniedReason(
                `Access is restricted to authorized organization emails. Please contact your workspace administrator.`
              );
              setProfile(null);
              setAuthReady(true);
              return;
            }
          }
        }

        const isConfiguredAdmin =
          normalizedEmail !== '' && normalizedEmail === currentSettings.adminEmail.toLowerCase();
        const userRef = doc(db, 'users', firebaseUser.uid);
        const snap = await getDoc(userRef);

        if (!snap.exists()) {
          const initialRole: UserRole =
            isBootstrapped || isConfiguredAdmin || preAssignedRole === 'manager'
              ? 'manager'
              : preAssignedRole === 'student'
              ? 'student'
              : 'staff';
          const cleanName = sanitizeString(
            preAssignedName || firebaseUser.displayName || normalizedEmail.split('@')[0] || 'Workspace Member',
            BLUEPRINT_LIMITS.DISPLAY_NAME_MAX,
            'Workspace Member'
          );
          const codeSuffix = firebaseUser.uid.slice(0, 4).toUpperCase();
          const newProfile = {
            uid: firebaseUser.uid,
            displayName: cleanName,
            role: initialRole,
            department: sanitizeString(
              preAssignedDept || (isBootstrapped || isConfiguredAdmin ? 'Management' : 'Operations'),
              BLUEPRINT_LIMITS.DEPARTMENT_MAX,
              'Operations'
            ),
            memberCode: `MAV-${codeSuffix}`,
            teamId: preAssignedTeamId || '',
            teamName: preAssignedTeamName || '',
            managerId: preAssignedManagerId || '',
            managerName: preAssignedManagerName || '',
            workspaceId: WORKSPACE_ID,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);

          await setDoc(doc(db, 'users', firebaseUser.uid, 'private', 'contact'), {
            uid: firebaseUser.uid,
            email: sanitizeString(normalizedEmail || 'user@mavi.local', BLUEPRINT_LIMITS.EMAIL_MAX),
            phone: '',
            updatedAt: serverTimestamp(),
          });

          setProfile({ id: firebaseUser.uid, ...newProfile });
        } else {
          const data = snap.data() as Omit<UserProfile, 'id'>;
          if ((isBootstrapped || isConfiguredAdmin) && data.role !== 'manager') {
            await updateDoc(userRef, { role: 'manager', updatedAt: serverTimestamp() });
            setProfile({ id: snap.id, ...data, role: 'manager' });
          } else {
            setProfile({ id: snap.id, ...data });
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const isManager = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    if (user.email?.toLowerCase() === BOOTSTRAPPED_MANAGER_EMAIL) return true;
    return profile?.role === 'manager';
  }, [user, profile]);

  // Real-time Firestore listeners (only attached once authenticated, verified, and authorized)
  useEffect(() => {
    if (!authReady || !user || needsEmailVerification || accessDeniedReason || !profile) {
      setUsers([]);
      setTeams([]);
      setAttendance([]);
      setLeaveRequests([]);
      setDocuments([]);
      setSyllabusModules([]);
      setHolidays([]);
      setPerformanceRecords([]);
      setSalesTransactions([]);
      setNotifications([]);
      setChatMessages([]);
      setAuthorizedEmails([]);
      return;
    }

    setLoadingData(true);
    seenNotifIdsRef.current.clear();
    initialNotifLoadedRef.current = false;

    const unsubscribers: (() => void)[] = [];

    const toComparable = (val: unknown): number | string => {
      if (!val) return 0;
      if (typeof val === 'string') return val;
      if (typeof val === 'number') return val;
      if (typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
        return (val as { toMillis: () => number }).toMillis();
      }
      return 0;
    };

    const subscribe = <T extends { id: string }>(
      colName: string,
      orderField: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      extraWhere?: [string, string],
      onDataExtra?: (items: T[]) => void
    ) => {
      const constraints = extraWhere
        ? [where(extraWhere[0], '==', extraWhere[1])]
        : [where('workspaceId', '==', WORKSPACE_ID)];
      const q = query(collection(db, colName), ...constraints);
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          const items = snapshot.docs
            .map(
              (d) =>
                ({
                  id: d.id,
                  ...(d.data() as Omit<T, 'id'>),
                }) as T
            )
            .filter((item) => {
              const wId = (item as Record<string, unknown>).workspaceId;
              return wId === undefined || wId === WORKSPACE_ID;
            })
            .sort((a, b) => {
              const av = toComparable((a as Record<string, unknown>)[orderField]);
              const bv = toComparable((b as Record<string, unknown>)[orderField]);
              if (typeof av === 'string' && typeof bv === 'string') {
                return bv.localeCompare(av);
              }
              return Number(bv) - Number(av);
            });
          setter(items);
          onDataExtra?.(items);
          setLoadingData(false);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, colName);
        }
      );
      unsubscribers.push(unsub);
    };

    const subscribeMerged = <T extends { id: string }>(
      colName: string,
      orderField: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      queries: [string, string][]
    ) => {
      const buckets = new Map<number, T[]>();
      const emitMerged = () => {
        const mergedMap = new Map<string, T>();
        buckets.forEach((arr) => {
          arr.forEach((item) => mergedMap.set(item.id, item));
        });
        const combined = Array.from(mergedMap.values())
          .filter((item) => {
            const wId = (item as Record<string, unknown>).workspaceId;
            return wId === undefined || wId === WORKSPACE_ID;
          })
          .sort((a, b) => {
            const av = toComparable((a as Record<string, unknown>)[orderField]);
            const bv = toComparable((b as Record<string, unknown>)[orderField]);
            if (typeof av === 'string' && typeof bv === 'string') {
              return bv.localeCompare(av);
            }
            return Number(bv) - Number(av);
          });
        setter(combined);
        setLoadingData(false);
      };

      queries.forEach(([field, val], idx) => {
        const q = query(collection(db, colName), where(field, '==', val));
        const unsub = onSnapshot(
          q,
          (snapshot) => {
            buckets.set(
              idx,
              snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) }) as T)
            );
            emitMerged();
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, colName);
          }
        );
        unsubscribers.push(unsub);
      });
    };

    // Workspace settings subscription
    unsubscribers.push(
      onSnapshot(
        doc(db, 'workspaceSettings', WORKSPACE_ID),
        (snap) => {
          if (snap.exists()) {
            setSettings({ id: snap.id, ...(snap.data() as Omit<WorkspaceSettings, 'id'>) });
          } else {
            setSettings(DEFAULT_SETTINGS);
          }
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, `workspaceSettings/${WORKSPACE_ID}`);
        }
      )
    );

    subscribe<UserProfile>('users', 'displayName', setUsers, undefined, (items) => {
      const mine = items.find((u) => u.uid === user.uid);
      if (mine) setProfile(mine);
    });
    subscribe<Team>('teams', 'name', setTeams);

    // Manager-scoped & Admin-scoped visibility for Attendance, Leave Requests & Syllabus
    const normalizedUserEmail = (user.email || '').trim().toLowerCase();
    const isBootstrapped = normalizedUserEmail === BOOTSTRAPPED_MANAGER_EMAIL;
    const isConfiguredTenantAdmin =
      isManager && normalizedUserEmail !== '' && normalizedUserEmail === settings.adminEmail.toLowerCase();

    if (isBootstrapped) {
      subscribe<AttendanceRecord>('attendance', 'createdAt', setAttendance);
      subscribe<LeaveRequest>('leaveRequests', 'createdAt', setLeaveRequests);
    } else if (isConfiguredTenantAdmin) {
      subscribe<AttendanceRecord>('attendance', 'createdAt', setAttendance, ['tenantAdminEmail', normalizedUserEmail]);
      subscribe<LeaveRequest>('leaveRequests', 'createdAt', setLeaveRequests, ['tenantAdminEmail', normalizedUserEmail]);
    } else if (isManager) {
      subscribeMerged<AttendanceRecord>('attendance', 'createdAt', setAttendance, [
        ['managerId', user.uid],
        ['userId', user.uid],
      ]);
      subscribeMerged<LeaveRequest>('leaveRequests', 'createdAt', setLeaveRequests, [
        ['managerId', user.uid],
        ['userId', user.uid],
      ]);
    } else {
      subscribe<AttendanceRecord>('attendance', 'createdAt', setAttendance, ['userId', user.uid]);
      subscribe<LeaveRequest>('leaveRequests', 'createdAt', setLeaveRequests, ['userId', user.uid]);
    }

    subscribe<SyllabusModule>(
      'syllabusModules',
      'updatedAt',
      setSyllabusModules,
      isBootstrapped
        ? undefined
        : isConfiguredTenantAdmin
        ? ['tenantAdminEmail', normalizedUserEmail]
        : ['authorId', user.uid]
    );

    if (isManager) {
      if (isBootstrapped) {
        subscribe<AuthorizedEmail>('authorizedEmails', 'createdAt', setAuthorizedEmails);
      } else {
        subscribeMerged<AuthorizedEmail>('authorizedEmails', 'createdAt', setAuthorizedEmails, [
          ['createdBy', user.uid],
          ['managerId', user.uid],
        ]);
      }
    }

    subscribe<StaffDocument>('staffDocuments', 'updatedAt', setDocuments);
    subscribe<Holiday>('holidays', 'date', setHolidays);
    subscribe<StudentPerformance>('studentPerformance', 'updatedAt', setPerformanceRecords);
    subscribe<SalesTransaction>('salesTransactions', 'transactionDate', setSalesTransactions);
    subscribe<ChatMessage>('chatMessages', 'createdAt', setChatMessages);
    subscribe<NotificationEvent>('notifications', 'createdAt', setNotifications, undefined, (items) => {
      if (!initialNotifLoadedRef.current) {
        items.forEach((n) => seenNotifIdsRef.current.add(n.id));
        initialNotifLoadedRef.current = true;
        return;
      }
      for (const n of items) {
        if (!seenNotifIdsRef.current.has(n.id)) {
          seenNotifIdsRef.current.add(n.id);
          if (!n.isRead) {
            setToastAlert({ id: n.id, title: n.title, message: n.message });
            if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
              try {
                new Notification(n.title, { body: n.message });
              } catch {
                // Ignore browser notification failure
              }
            }
          }
        }
      }
    });

    return () => {
      unsubscribers.forEach((u) => u());
    };
  }, [authReady, user, needsEmailVerification, accessDeniedReason, profile?.uid, isManager, settings.adminEmail]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setAuthError(msg);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Email/Password sign-in is not enabled yet in Firebase Console. Enable Authentication → Sign-in method → Email/Password in your Firebase Console to allow Zoho Mail or custom domain logins.'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Unable to sign in with email.');
      }
    }
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
      }
      await sendEmailVerification(cred.user);
      setAuthNotice(`Verification email sent to ${email.trim()}. Please verify your inbox, then click Refresh Verification.`);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Email/Password sign-up is not enabled yet in Firebase Console. Enable Authentication → Sign-in method → Email/Password in Firebase Console to allow Zoho Mail or custom domain accounts.'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Unable to create account.');
      }
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice(`Verification link re-sent to ${auth.currentUser.email}.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not send verification email.');
    }
  }, []);

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    if (auth.currentUser.emailVerified) {
      window.location.reload();
    } else {
      setAuthError('Email is still not verified. Please click the verification link in your mailbox first.');
    }
  }, []);

  const logoutUser = useCallback(async () => {
    setAccessDeniedReason(null);
    setNeedsEmailVerification(false);
    await signOut(auth);
  }, []);

  const updateWorkspaceSettings = useCallback(
    async (
      partial: Partial<Omit<WorkspaceSettings, 'id' | 'workspaceId' | 'updatedBy' | 'updatedAt'>>
    ) => {
      if (!user) return;
      const merged: WorkspaceSettings = {
        ...settings,
        ...partial,
      };
      // Automatically recommend theme when business type changes if theme wasn't explicitly specified in the same call
      if (partial.businessType && !partial.themePreset) {
        merged.themePreset =
          partial.businessType === 'small_business' ? 'emerald_commerce' : 'mavi_guardian';
      }
      try {
        await setDoc(doc(db, 'workspaceSettings', WORKSPACE_ID), {
          workspaceId: WORKSPACE_ID,
          brandName: sanitizeString(merged.brandName, BLUEPRINT_LIMITS.BRAND_NAME_MAX, 'Mavi Workspace'),
          logoUrl: sanitizeString(merged.logoUrl, BLUEPRINT_LIMITS.LOGO_URL_MAX, MINI_GUARDIAN_IMAGE),
          showMiniGuardian: Boolean(merged.showMiniGuardian),
          businessType: merged.businessType as BusinessType,
          themePreset: merged.themePreset as ThemePreset,
          restrictToAuthorizedEmails: Boolean(merged.restrictToAuthorizedEmails),
          adminEmail: sanitizeString(merged.adminEmail, BLUEPRINT_LIMITS.EMAIL_MAX, BOOTSTRAPPED_MANAGER_EMAIL).toLowerCase(),
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `workspaceSettings/${WORKSPACE_ID}`);
      }
    },
    [user, settings]
  );

  const addAuthorizedEmail = useCallback(
    async (input: {
      email: string;
      displayName: string;
      assignedRole: UserRole;
      department: string;
      teamId?: string;
      teamName?: string;
      managerId?: string;
      managerName?: string;
    }) => {
      if (!user) return;
      const cleanEmail = sanitizeString(input.email, BLUEPRINT_LIMITS.EMAIL_MAX, '').toLowerCase();
      if (!cleanEmail.includes('@')) return;
      const docId = emailToDocId(cleanEmail);
      try {
        await setDoc(doc(db, 'authorizedEmails', docId), {
          email: cleanEmail,
          displayName: sanitizeString(input.displayName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, cleanEmail.split('@')[0]),
          assignedRole: input.assignedRole,
          department: sanitizeString(input.department, BLUEPRINT_LIMITS.DEPARTMENT_MAX, 'Operations'),
          teamId: sanitizeString(input.teamId || '', 128, ''),
          teamName: sanitizeString(input.teamName || '', BLUEPRINT_LIMITS.TEAM_NAME_MAX, ''),
          managerId: sanitizeString(input.managerId || '', 128, ''),
          managerName: sanitizeString(input.managerName || '', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, ''),
          createdBy: user.uid,
          workspaceId: WORKSPACE_ID,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `authorizedEmails/${docId}`);
      }
    },
    [user]
  );

  const removeAuthorizedEmail = useCallback(async (entryId: string) => {
    try {
      await deleteDoc(doc(db, 'authorizedEmails', entryId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `authorizedEmails/${entryId}`);
    }
  }, []);

  const createTeam = useCallback(
    async (input: {
      name: string;
      department: string;
      description: string;
      managerId: string;
      managerName: string;
      managerEmail: string;
    }) => {
      if (!user) return;
      const cleanName = sanitizeString(input.name, BLUEPRINT_LIMITS.TEAM_NAME_MAX, 'Operations Team');
      const cleanDept = sanitizeString(input.department, BLUEPRINT_LIMITS.DEPARTMENT_MAX, 'Operations');
      const mgrId = sanitizeId(input.managerId || user.uid);
      const mgrName = sanitizeString(input.managerName || profile?.displayName || 'Manager', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'Manager');
      try {
        const teamRef = await addDoc(collection(db, 'teams'), {
          name: cleanName,
          department: cleanDept,
          description: sanitizeString(input.description, BLUEPRINT_LIMITS.TEAM_DESC_MAX, ''),
          managerId: mgrId,
          managerName: mgrName,
          managerEmail: sanitizeString(input.managerEmail || '', BLUEPRINT_LIMITS.EMAIL_MAX, ''),
          tenantAdminEmail: (settings.adminEmail || BOOTSTRAPPED_MANAGER_EMAIL).toLowerCase(),
          workspaceId: WORKSPACE_ID,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        // Ensure assigned manager has manager role & team linkage
        const targetMgr = users.find((u) => u.uid === mgrId);
        if (targetMgr) {
          await updateDoc(doc(db, 'users', targetMgr.id), {
            role: 'manager',
            teamId: teamRef.id,
            teamName: cleanName,
            managerId: mgrId,
            managerName: mgrName,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'teams');
      }
    },
    [user, profile, settings.adminEmail, users]
  );

  const deleteTeam = useCallback(async (teamId: string) => {
    try {
      await deleteDoc(doc(db, 'teams', teamId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `teams/${teamId}`);
    }
  }, []);

  const assignMemberToTeam = useCallback(async (targetUser: UserProfile, team: Team | null) => {
    try {
      await updateDoc(doc(db, 'users', targetUser.id), {
        teamId: team ? team.id : '',
        teamName: team ? team.name : '',
        managerId: team ? team.managerId : '',
        managerName: team ? team.managerName : '',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.id}`);
    }
  }, []);

  const emitNotification = useCallback(
    async (
      type: NotificationType,
      title: string,
      message: string,
      recipientRole: 'all' | 'manager' | 'staff' | 'student' = 'all',
      recipientId = 'broadcast'
    ) => {
      if (!user) return;
      try {
        await addDoc(collection(db, 'notifications'), {
          recipientRole,
          recipientId: sanitizeString(recipientId, 128, 'broadcast'),
          actorId: user.uid,
          actorName: sanitizeString(profile?.displayName || user.displayName || 'Member', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'Member'),
          type,
          title: sanitizeString(title, BLUEPRINT_LIMITS.NOTIF_TITLE_MAX, 'Workspace Update'),
          message: sanitizeString(message, BLUEPRINT_LIMITS.NOTIF_MSG_MAX, 'New update posted.'),
          isRead: false,
          workspaceId: WORKSPACE_ID,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'notifications');
      }
    },
    [user, profile]
  );

  const populateSampleData = useCallback(async () => {
    if (!user) return;
    try {
      await seedInitialWorkspaceData(
        user.uid,
        sanitizeString(profile?.displayName || user.displayName || 'Workspace Manager', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX)
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'workspace-seed');
    }
  }, [user, profile]);

  const clockIn = useCallback(
    async (memberType: MemberType, department: string, status: AttendanceStatus, notes: string) => {
      if (!user) return;
      try {
        const nowTime = currentClockTime();
        await addDoc(collection(db, 'attendance'), {
          userId: user.uid,
          userName: sanitizeString(profile?.displayName || user.displayName || 'Member', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'Member'),
          memberType,
          department: sanitizeString(department, BLUEPRINT_LIMITS.DEPARTMENT_MAX, 'Operations'),
          date: todayIsoDate(),
          loginTime: nowTime,
          logoutTime: '',
          durationMinutes: 0,
          status: status === 'checked_out' ? 'present' : status,
          notes: sanitizeString(notes, BLUEPRINT_LIMITS.NOTES_MAX, ''),
          teamId: profile?.teamId || '',
          teamName: profile?.teamName || '',
          managerId: profile?.managerId || (isManager ? user.uid : ''),
          tenantAdminEmail: (settings.adminEmail || BOOTSTRAPPED_MANAGER_EMAIL).toLowerCase(),
          workspaceId: WORKSPACE_ID,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'attendance');
      }
    },
    [user, profile, isManager, settings.adminEmail]
  );

  const clockOut = useCallback(async (record: AttendanceRecord) => {
    if (!user) return;
    try {
      const end = currentClockTime();
      const duration = computeMinutesBetween(record.loginTime, end);
      await updateDoc(doc(db, 'attendance', record.id), {
        logoutTime: end,
        durationMinutes: duration,
        status: 'checked_out',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `attendance/${record.id}`);
    }
  }, [user]);

  const addAttendanceEntry = useCallback(
    async (input: {
      userId?: string;
      userName: string;
      memberType: MemberType;
      department: string;
      date: string;
      loginTime: string;
      logoutTime: string;
      status: AttendanceStatus;
      notes: string;
      teamId?: string;
      teamName?: string;
      managerId?: string;
    }) => {
      if (!user) return;
      try {
        const logout = sanitizeString(input.logoutTime, BLUEPRINT_LIMITS.TIME_MAX, '');
        const login = sanitizeString(input.loginTime, BLUEPRINT_LIMITS.TIME_MAX, '09:00');
        const duration = logout ? computeMinutesBetween(login, logout) : 0;
        await addDoc(collection(db, 'attendance'), {
          userId: sanitizeId(input.userId || user.uid),
          userName: sanitizeString(input.userName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'Member'),
          memberType: input.memberType,
          department: sanitizeString(input.department, BLUEPRINT_LIMITS.DEPARTMENT_MAX, 'Operations'),
          date: sanitizeDate(input.date, todayIsoDate()),
          loginTime: login,
          logoutTime: logout,
          durationMinutes: duration,
          status: input.status,
          notes: sanitizeString(input.notes, BLUEPRINT_LIMITS.NOTES_MAX, ''),
          teamId: sanitizeString(input.teamId ?? profile?.teamId ?? '', 128, ''),
          teamName: sanitizeString(input.teamName ?? profile?.teamName ?? '', BLUEPRINT_LIMITS.TEAM_NAME_MAX, ''),
          managerId: sanitizeString(input.managerId ?? (profile?.managerId || (isManager ? user.uid : '')), 128, ''),
          tenantAdminEmail: (settings.adminEmail || BOOTSTRAPPED_MANAGER_EMAIL).toLowerCase(),
          workspaceId: WORKSPACE_ID,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'attendance');
      }
    },
    [user, profile, isManager, settings.adminEmail]
  );

  const deleteAttendanceEntry = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'attendance', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `attendance/${id}`);
    }
  }, []);

  const submitLeaveRequest = useCallback(
    async (input: { leaveType: LeaveType; startDate: string; endDate: string; reason: string }) => {
      if (!user) return;
      try {
        const start = sanitizeDate(input.startDate, todayIsoDate());
        const end = sanitizeDate(input.endDate, start);
        const daysCount = calculateDaysInclusive(start, end);
        const applicantName = sanitizeString(profile?.displayName || user.displayName || 'Staff Member', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'Staff Member');
        const targetManagerId = profile?.managerId || '';
        const targetManagerName = profile?.managerName || '';
        await addDoc(collection(db, 'leaveRequests'), {
          userId: user.uid,
          userName: applicantName,
          department: sanitizeString(profile?.department || 'Operations', BLUEPRINT_LIMITS.DEPARTMENT_MAX, 'Operations'),
          leaveType: input.leaveType,
          startDate: start,
          endDate: end >= start ? end : start,
          daysCount,
          reason: sanitizeString(input.reason, BLUEPRINT_LIMITS.LEAVE_REASON_MAX, 'Leave requested'),
          status: 'pending',
          reviewedBy: '',
          reviewNote: '',
          teamId: profile?.teamId || '',
          teamName: profile?.teamName || '',
          managerId: targetManagerId,
          managerName: targetManagerName,
          tenantAdminEmail: (settings.adminEmail || BOOTSTRAPPED_MANAGER_EMAIL).toLowerCase(),
          workspaceId: WORKSPACE_ID,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await emitNotification(
          'leave_submitted',
          'Leave Approval Requested',
          `${applicantName} requested ${daysCount} day(s) of ${input.leaveType} leave (${start})${
            targetManagerName ? ` · Assigned to ${targetManagerName}` : ''
          }.`,
          'manager',
          targetManagerId || 'broadcast'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'leaveRequests');
      }
    },
    [user, profile, settings.adminEmail, emitNotification]
  );

  const decideLeaveRequest = useCallback(
    async (req: LeaveRequest, status: Exclude<LeaveStatus, 'pending'>, reviewNote: string) => {
      if (!user) return;
      try {
        const reviewer = sanitizeString(profile?.displayName || user.displayName || 'Manager', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'Manager');
        await updateDoc(doc(db, 'leaveRequests', req.id), {
          status,
          reviewedBy: reviewer,
          reviewNote: sanitizeString(reviewNote, BLUEPRINT_LIMITS.REVIEW_NOTE_MAX, status === 'approved' ? 'Approved' : 'Declined'),
          updatedAt: serverTimestamp(),
        });
        await emitNotification(
          'leave_decision',
          `Leave Request ${status === 'approved' ? 'Approved' : 'Rejected'}`,
          `${req.userName}'s ${req.leaveType} leave (${req.startDate}) was ${status} by ${reviewer}.`,
          'all',
          req.userId
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `leaveRequests/${req.id}`);
      }
    },
    [user, profile, emitNotification]
  );

  const deleteLeaveRequest = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'leaveRequests', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `leaveRequests/${id}`);
    }
  }, []);

  const saveDocument = useCallback(
    async (input: {
      id?: string;
      title: string;
      category: DocumentCategory;
      department: string;
      content: string;
      version: string;
      status: DocumentStatus;
    }) => {
      if (!user) return;
      const cleanTitle = sanitizeString(input.title, BLUEPRINT_LIMITS.DOC_TITLE_MAX, 'Untitled Document');
      const payload = {
        title: cleanTitle,
        category: input.category,
        department: sanitizeString(input.department, BLUEPRINT_LIMITS.DEPARTMENT_MAX, 'Operations'),
        content: sanitizeString(input.content, BLUEPRINT_LIMITS.DOC_CONTENT_MAX, 'Document content'),
        version: sanitizeString(input.version, BLUEPRINT_LIMITS.DOC_VERSION_MAX, 'v1.0'),
        status: input.status,
        updatedAt: serverTimestamp(),
      };
      try {
        if (input.id) {
          await updateDoc(doc(db, 'staffDocuments', input.id), payload);
        } else {
          await addDoc(collection(db, 'staffDocuments'), {
            ...payload,
            authorId: user.uid,
            authorName: sanitizeString(profile?.displayName || user.displayName || 'Staff', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'Staff'),
            workspaceId: WORKSPACE_ID,
            createdAt: serverTimestamp(),
          });
        }
        if (input.status === 'published') {
          await emitNotification(
            'document_published',
            'Staff Document Published',
            `${cleanTitle} (${payload.version}) is now published in ${payload.department}.`,
            'all'
          );
        }
      } catch (err) {
        handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, 'staffDocuments');
      }
    },
    [user, profile, emitNotification]
  );

  const deleteDocument = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'staffDocuments', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `staffDocuments/${id}`);
    }
  }, []);

  const saveSyllabusModule = useCallback(
    async (input: {
      id?: string;
      courseCode: string;
      courseTitle: string;
      moduleTitle: string;
      instructorName: string;
      department: string;
      term: string;
      totalUnits: number;
      completedUnits: number;
      targetDate: string;
      description: string;
      status: SyllabusStatus;
    }) => {
      if (!user) return;
      const totalUnits = clampNumber(Math.round(input.totalUnits), 1, 100);
      const completedUnits = clampNumber(Math.round(input.completedUnits), 0, totalUnits);
      const payload = {
        courseCode: sanitizeString(input.courseCode, BLUEPRINT_LIMITS.COURSE_CODE_MAX, 'MAV-100'),
        courseTitle: sanitizeString(input.courseTitle, BLUEPRINT_LIMITS.COURSE_TITLE_MAX, 'Course'),
        moduleTitle: sanitizeString(input.moduleTitle, BLUEPRINT_LIMITS.MODULE_TITLE_MAX, 'Module'),
        instructorName: sanitizeString(input.instructorName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'Instructor'),
        department: sanitizeString(input.department, BLUEPRINT_LIMITS.DEPARTMENT_MAX, 'Academic'),
        term: sanitizeString(input.term, BLUEPRINT_LIMITS.TERM_MAX, 'Fall 2026'),
        totalUnits,
        completedUnits,
        targetDate: sanitizeDate(input.targetDate, todayIsoDate()),
        description: sanitizeString(input.description, BLUEPRINT_LIMITS.SYLLABUS_DESC_MAX, ''),
        status: completedUnits >= totalUnits ? 'completed' : input.status,
        tenantAdminEmail: (settings.adminEmail || BOOTSTRAPPED_MANAGER_EMAIL).toLowerCase(),
        updatedAt: serverTimestamp(),
      };
      try {
        if (input.id) {
          await updateDoc(doc(db, 'syllabusModules', input.id), payload);
        } else {
          await addDoc(collection(db, 'syllabusModules'), {
            ...payload,
            authorId: user.uid,
            workspaceId: WORKSPACE_ID,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, 'syllabusModules');
      }
    },
    [user, settings.adminEmail]
  );

  const updateSyllabusUnits = useCallback(async (mod: SyllabusModule, delta: number) => {
    try {
      const nextUnits = clampNumber(mod.completedUnits + delta, 0, mod.totalUnits);
      const nextStatus: SyllabusStatus =
        nextUnits >= mod.totalUnits ? 'completed' : nextUnits > 0 ? 'in_progress' : 'planned';
      await updateDoc(doc(db, 'syllabusModules', mod.id), {
        completedUnits: nextUnits,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `syllabusModules/${mod.id}`);
    }
  }, []);

  const deleteSyllabusModule = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'syllabusModules', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `syllabusModules/${id}`);
    }
  }, []);

  const saveHoliday = useCallback(
    async (input: {
      id?: string;
      title: string;
      date: string;
      endDate: string;
      category: HolidayCategory;
      appliesTo: HolidayAudience;
      notes: string;
    }) => {
      if (!user) return;
      const start = sanitizeDate(input.date, todayIsoDate());
      const end = sanitizeDate(input.endDate, start);
      const title = sanitizeString(input.title, BLUEPRINT_LIMITS.HOLIDAY_TITLE_MAX, 'Holiday');
      const payload = {
        title,
        date: start,
        endDate: end >= start ? end : start,
        category: input.category,
        appliesTo: input.appliesTo,
        notes: sanitizeString(input.notes, BLUEPRINT_LIMITS.HOLIDAY_NOTES_MAX, ''),
        updatedAt: serverTimestamp(),
      };
      try {
        if (input.id) {
          await updateDoc(doc(db, 'holidays', input.id), payload);
        } else {
          await addDoc(collection(db, 'holidays'), {
            ...payload,
            createdBy: user.uid,
            workspaceId: WORKSPACE_ID,
            createdAt: serverTimestamp(),
          });
        }
        await emitNotification(
          'holiday_update',
          'Holiday Calendar Updated',
          `${title} scheduled for ${start}${end > start ? ` to ${end}` : ''} (${input.appliesTo}).`,
          'all'
        );
      } catch (err) {
        handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, 'holidays');
      }
    },
    [user, emitNotification]
  );

  const deleteHoliday = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'holidays', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `holidays/${id}`);
    }
  }, []);

  const savePerformanceRecord = useCallback(
    async (input: {
      id?: string;
      studentName: string;
      studentCode: string;
      cohort: string;
      subject: string;
      term: string;
      attendanceRate: number;
      assessmentScore: number;
      projectScore: number;
      overallGrade: string;
      status: PerformanceStatus;
      remarks: string;
    }) => {
      if (!user) return;
      const payload = {
        studentName: sanitizeString(input.studentName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'Student'),
        studentCode: sanitizeString(input.studentCode, BLUEPRINT_LIMITS.STUDENT_CODE_MAX, 'STU-100'),
        cohort: sanitizeString(input.cohort, BLUEPRINT_LIMITS.DEPARTMENT_MAX, 'Cohort Alpha'),
        subject: sanitizeString(input.subject, BLUEPRINT_LIMITS.SUBJECT_MAX, 'General'),
        term: sanitizeString(input.term, BLUEPRINT_LIMITS.TERM_MAX, 'Fall 2026'),
        attendanceRate: clampNumber(Number(input.attendanceRate), 0, 100),
        assessmentScore: clampNumber(Number(input.assessmentScore), 0, 100),
        projectScore: clampNumber(Number(input.projectScore), 0, 100),
        overallGrade: sanitizeString(input.overallGrade, 8, 'B'),
        status: input.status,
        remarks: sanitizeString(input.remarks, BLUEPRINT_LIMITS.REMARKS_MAX, ''),
        updatedAt: serverTimestamp(),
      };
      try {
        if (input.id) {
          await updateDoc(doc(db, 'studentPerformance', input.id), payload);
        } else {
          await addDoc(collection(db, 'studentPerformance'), {
            ...payload,
            recordedBy: user.uid,
            workspaceId: WORKSPACE_ID,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, 'studentPerformance');
      }
    },
    [user]
  );

  const deletePerformanceRecord = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'studentPerformance', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `studentPerformance/${id}`);
    }
  }, []);

  const saveSalesTransaction = useCallback(
    async (input: {
      id?: string;
      invoiceNumber: string;
      clientName: string;
      clientCountry: string;
      itemDescription: string;
      category: SalesCategory;
      quantity: number;
      unitPrice: number;
      currency: SupportedCurrency;
      customFxRate?: number;
      paymentMethod: PaymentMethod;
      paymentStatus: PaymentStatus;
      transactionDate: string;
    }) => {
      if (!user) return;
      const quantity = clampNumber(Math.round(input.quantity), 1, 10000);
      const unitPrice = clampNumber(Number(input.unitPrice), 0, 10000000);
      const fxRateToBase =
        input.customFxRate && input.customFxRate > 0
          ? clampNumber(Number(input.customFxRate), 0.00001, 100000)
          : computeRateToBase(input.currency, baseCurrency, fxRatesFromUSD);
      const amountOriginal = clampNumber(Number((quantity * unitPrice).toFixed(2)), 0, 100000000);
      const amountBase = clampNumber(Number((amountOriginal * fxRateToBase).toFixed(2)), 0, 100000000);

      const invoiceNumber = sanitizeString(input.invoiceNumber, BLUEPRINT_LIMITS.INVOICE_NO_MAX, `INV-${Date.now().toString().slice(-6)}`);
      const payload = {
        invoiceNumber,
        clientName: sanitizeString(input.clientName, BLUEPRINT_LIMITS.CLIENT_NAME_MAX, 'Client'),
        clientCountry: sanitizeString(input.clientCountry, BLUEPRINT_LIMITS.CLIENT_COUNTRY_MAX, 'International'),
        itemDescription: sanitizeString(input.itemDescription, BLUEPRINT_LIMITS.ITEM_DESC_MAX, 'Service'),
        category: input.category,
        quantity,
        unitPrice,
        currency: input.currency,
        fxRateToBase,
        baseCurrency,
        amountOriginal,
        amountBase,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentStatus,
        transactionDate: sanitizeDate(input.transactionDate, todayIsoDate()),
        updatedAt: serverTimestamp(),
      };

      try {
        if (input.id) {
          await updateDoc(doc(db, 'salesTransactions', input.id), payload);
        } else {
          await addDoc(collection(db, 'salesTransactions'), {
            ...payload,
            createdBy: user.uid,
            workspaceId: WORKSPACE_ID,
            createdAt: serverTimestamp(),
          });
          await emitNotification(
            'sale_recorded',
            'International Sale Recorded',
            `${invoiceNumber} for ${payload.clientName} (${amountOriginal} ${input.currency}) recorded.`,
            'manager'
          );
        }
      } catch (err) {
        handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, 'salesTransactions');
      }
    },
    [user, baseCurrency, fxRatesFromUSD, emitNotification]
  );

  const updateSalesStatus = useCallback(async (tx: SalesTransaction, paymentStatus: PaymentStatus) => {
    try {
      await updateDoc(doc(db, 'salesTransactions', tx.id), {
        paymentStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `salesTransactions/${tx.id}`);
    }
  }, []);

  const deleteSalesTransaction = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'salesTransactions', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `salesTransactions/${id}`);
    }
  }, []);

  const updateMemberRoleAndDept = useCallback(
    async (targetUser: UserProfile, role: UserRole, department: string) => {
      try {
        await updateDoc(doc(db, 'users', targetUser.id), {
          role,
          department: sanitizeString(department, BLUEPRINT_LIMITS.DEPARTMENT_MAX, targetUser.department),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.id}`);
      }
    },
    []
  );

  const markNotificationRead = useCallback(async (notifId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), { isRead: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${notifId}`);
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.isRead);
    await Promise.all(
      unread.map((n) =>
        updateDoc(doc(db, 'notifications', n.id), { isRead: true }).catch((err) =>
          handleFirestoreError(err, OperationType.UPDATE, `notifications/${n.id}`)
        )
      )
    );
  }, [notifications]);

  const sendChatMessage = useCallback(
    async (channelId: string, channelName: string, text: string) => {
      if (!user) return;
      const cleanText = sanitizeString(text, BLUEPRINT_LIMITS.CHAT_TEXT_MAX, '');
      if (!cleanText) return;
      try {
        await addDoc(collection(db, 'chatMessages'), {
          channelId: sanitizeId(channelId || 'general'),
          channelName: sanitizeString(channelName || 'General Team', BLUEPRINT_LIMITS.TEAM_NAME_MAX, 'General Team'),
          senderId: user.uid,
          senderName: sanitizeString(profile?.displayName || user.displayName || 'Member', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX, 'Member'),
          senderRole: profile?.role || (isManager ? 'manager' : 'staff'),
          senderDepartment: sanitizeString(profile?.department || 'Operations', BLUEPRINT_LIMITS.DEPARTMENT_MAX, 'Operations'),
          text: cleanText,
          workspaceId: WORKSPACE_ID,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'chatMessages');
      }
    },
    [user, profile, isManager]
  );

  const deleteChatMessage = useCallback(async (messageId: string) => {
    try {
      await deleteDoc(doc(db, 'chatMessages', messageId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `chatMessages/${messageId}`);
    }
  }, []);

  const value: WorkspaceContextValue = {
    authReady,
    user,
    profile,
    isManager,
    needsEmailVerification,
    accessDeniedReason,
    isDarkMode,
    toggleDarkMode,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    refreshAuthUser,
    logoutUser,
    authError,
    authNotice,
    settings,
    authorizedEmails,
    teams,
    updateWorkspaceSettings,
    addAuthorizedEmail,
    removeAuthorizedEmail,
    createTeam,
    deleteTeam,
    assignMemberToTeam,
    users,
    attendance,
    leaveRequests,
    documents,
    syllabusModules,
    holidays,
    performanceRecords,
    salesTransactions,
    notifications,
    chatMessages,
    loadingData,
    baseCurrency,
    setBaseCurrency,
    fxRatesFromUSD,
    fxSource,
    fxUpdatedAt,
    refreshFxRates,
    pushPermission,
    requestPushPermission,
    toastAlert,
    dismissToast,
    populateSampleData,
    clockIn,
    clockOut,
    addAttendanceEntry,
    deleteAttendanceEntry,
    submitLeaveRequest,
    decideLeaveRequest,
    deleteLeaveRequest,
    saveDocument,
    deleteDocument,
    saveSyllabusModule,
    updateSyllabusUnits,
    deleteSyllabusModule,
    saveHoliday,
    deleteHoliday,
    savePerformanceRecord,
    deletePerformanceRecord,
    saveSalesTransaction,
    updateSalesStatus,
    deleteSalesTransaction,
    updateMemberRoleAndDept,
    markNotificationRead,
    markAllNotificationsRead,
    sendChatMessage,
    deleteChatMessage,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
