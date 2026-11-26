import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { BOOTSTRAPPED_MANAGER_EMAIL, db, WORKSPACE_ID } from './firebase';
import { todayIsoDate } from './validation';

export async function seedInitialWorkspaceData(uid: string, displayName: string): Promise<void> {
  const batch = writeBatch(db);
  const today = todayIsoDate();

  const attendanceSeeds = [
    {
      id: 'att_seed_1',
      userId: uid,
      userName: displayName,
      memberType: 'staff',
      department: 'Operations',
      date: today,
      loginTime: '08:52',
      logoutTime: '',
      durationMinutes: 0,
      status: 'present',
      notes: 'Morning leadership briefing & sprint review',
    },
    {
      id: 'att_seed_2',
      userId: uid,
      userName: 'Elif Demir',
      memberType: 'staff',
      department: 'Curriculum',
      date: today,
      loginTime: '09:05',
      logoutTime: '17:20',
      durationMinutes: 495,
      status: 'checked_out',
      notes: 'Completed Q4 syllabus workshop',
    },
    {
      id: 'att_seed_3',
      userId: uid,
      userName: 'Kerem Yilmaz',
      memberType: 'student',
      department: 'Data Science Cohort',
      date: today,
      loginTime: '09:18',
      logoutTime: '15:45',
      durationMinutes: 387,
      status: 'late',
      notes: 'Lab session attendance logged',
    },
  ];

  batch.set(doc(db, 'teams', 'team_seed_1'), {
    name: 'Core Operations Team',
    department: 'Operations',
    description: 'Primary operations and instruction team reporting to the workspace manager.',
    managerId: uid,
    managerName: displayName,
    managerEmail: BOOTSTRAPPED_MANAGER_EMAIL,
    tenantAdminEmail: BOOTSTRAPPED_MANAGER_EMAIL,
    workspaceId: WORKSPACE_ID,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  for (const item of attendanceSeeds) {
    batch.set(doc(db, 'attendance', item.id), {
      ...item,
      teamId: 'team_seed_1',
      teamName: 'Core Operations Team',
      managerId: uid,
      tenantAdminEmail: BOOTSTRAPPED_MANAGER_EMAIL,
      workspaceId: WORKSPACE_ID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const leaveSeeds = [
    {
      id: 'leave_seed_1',
      userId: uid,
      userName: 'Selin Kaya',
      department: 'Instruction',
      leaveType: 'annual',
      startDate: '2026-11-24',
      endDate: '2026-11-26',
      daysCount: 3,
      reason: 'Family travel scheduled around regional break',
      status: 'pending',
      reviewedBy: '',
      reviewNote: '',
    },
    {
      id: 'leave_seed_2',
      userId: uid,
      userName: 'Mert Arslan',
      department: 'Engineering',
      leaveType: 'academic',
      startDate: '2026-12-03',
      endDate: '2026-12-04',
      daysCount: 2,
      reason: 'Attending international education technology symposium',
      status: 'pending',
      reviewedBy: '',
      reviewNote: '',
    },
  ];

  for (const item of leaveSeeds) {
    batch.set(doc(db, 'leaveRequests', item.id), {
      ...item,
      teamId: 'team_seed_1',
      teamName: 'Core Operations Team',
      managerId: uid,
      managerName: displayName,
      tenantAdminEmail: BOOTSTRAPPED_MANAGER_EMAIL,
      workspaceId: WORKSPACE_ID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const docSeeds = [
    {
      id: 'doc_seed_1',
      authorId: uid,
      authorName: displayName,
      title: 'Hybrid Attendance & Clock-In Standard Operating Procedure',
      category: 'sop',
      department: 'Operations',
      content:
        'All staff and cohort students log daily arrival via Mavi Workspace before 09:15 local time. Remote days must be tagged with the remote status and include a short session objective.',
      version: 'v2.1',
      status: 'published',
    },
    {
      id: 'doc_seed_2',
      authorId: uid,
      authorName: displayName,
      title: 'International Tuition & Multi-Currency Settlement Policy',
      category: 'policy',
      department: 'Finance',
      content:
        'Invoices issued in EUR, GBP, TRY, JPY, AED, or INR are benchmarked to the daily reference FX rate at issue time. Wire transfer and Wise settlements reconcile within 48 hours.',
      version: 'v1.4',
      status: 'published',
    },
  ];

  for (const item of docSeeds) {
    batch.set(doc(db, 'staffDocuments', item.id), {
      ...item,
      workspaceId: WORKSPACE_ID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const syllabusSeeds = [
    {
      id: 'syl_seed_1',
      authorId: uid,
      courseCode: 'MAV-101',
      courseTitle: 'Applied Data Analytics',
      moduleTitle: 'Statistical Inference & Experiment Design',
      instructorName: 'Dr. Elif Demir',
      department: 'Data Science',
      term: 'Fall 2026',
      totalUnits: 12,
      completedUnits: 9,
      targetDate: '2026-12-10',
      description: 'Hypothesis testing, A/B design, and confidence interval modeling.',
      status: 'in_progress',
    },
    {
      id: 'syl_seed_2',
      authorId: uid,
      courseCode: 'MAV-204',
      courseTitle: 'Global Commerce Systems',
      moduleTitle: 'Cross-Border Payments & Treasury',
      instructorName: 'Deniz Aksoy',
      department: 'Business',
      term: 'Fall 2026',
      totalUnits: 8,
      completedUnits: 8,
      targetDate: '2026-11-15',
      description: 'FX settlement risk, invoicing compliance, and multi-currency ledgers.',
      status: 'completed',
    },
    {
      id: 'syl_seed_3',
      authorId: uid,
      courseCode: 'MAV-310',
      courseTitle: 'Full-Stack Web Architecture',
      moduleTitle: 'Distributed Cloud Databases & Security',
      instructorName: 'Caner Ozkan',
      department: 'Engineering',
      term: 'Fall 2026',
      totalUnits: 10,
      completedUnits: 4,
      targetDate: '2026-12-22',
      description: 'Zero-trust access control, real-time sync, and serverless deployment.',
      status: 'in_progress',
    },
  ];

  for (const item of syllabusSeeds) {
    batch.set(doc(db, 'syllabusModules', item.id), {
      ...item,
      tenantAdminEmail: BOOTSTRAPPED_MANAGER_EMAIL,
      workspaceId: WORKSPACE_ID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const holidaySeeds = [
    {
      id: 'hol_seed_1',
      createdBy: uid,
      title: 'Term Mid-Semester Academic Recess',
      date: '2026-11-27',
      endDate: '2026-11-28',
      category: 'academic',
      appliesTo: 'students',
      notes: 'Classes paused for faculty grading and syllabus review.',
    },
    {
      id: 'hol_seed_2',
      createdBy: uid,
      title: 'Winter Solstice Company & Campus Break',
      date: '2026-12-25',
      endDate: '2026-12-26',
      category: 'company',
      appliesTo: 'all',
      notes: 'All campus offices and online cohorts closed.',
    },
    {
      id: 'hol_seed_3',
      createdBy: uid,
      title: 'New Year Public Holiday',
      date: '2027-01-01',
      endDate: '2027-01-01',
      category: 'public',
      appliesTo: 'all',
      notes: 'Observed across all international offices.',
    },
  ];

  for (const item of holidaySeeds) {
    batch.set(doc(db, 'holidays', item.id), {
      ...item,
      workspaceId: WORKSPACE_ID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const perfSeeds = [
    {
      id: 'perf_seed_1',
      recordedBy: uid,
      studentName: 'Kerem Yilmaz',
      studentCode: 'STU-201',
      cohort: 'Cohort Alpha',
      subject: 'Applied Data Analytics',
      term: 'Fall 2026',
      attendanceRate: 96,
      assessmentScore: 91,
      projectScore: 94,
      overallGrade: 'A',
      status: 'excelling',
      remarks: 'Consistent lab leadership and high statistical accuracy.',
    },
    {
      id: 'perf_seed_2',
      recordedBy: uid,
      studentName: 'Aylin Karahan',
      studentCode: 'STU-202',
      cohort: 'Cohort Alpha',
      subject: 'Global Commerce Systems',
      term: 'Fall 2026',
      attendanceRate: 92,
      assessmentScore: 86,
      projectScore: 88,
      overallGrade: 'B+',
      status: 'on_track',
      remarks: 'Strong multi-currency capstone presentation.',
    },
    {
      id: 'perf_seed_3',
      recordedBy: uid,
      studentName: 'Lucas Meyer',
      studentCode: 'STU-203',
      cohort: 'Cohort Beta',
      subject: 'Full-Stack Web Architecture',
      term: 'Fall 2026',
      attendanceRate: 78,
      assessmentScore: 68,
      projectScore: 72,
      overallGrade: 'C+',
      status: 'needs_support',
      remarks: 'Scheduled for weekly office hours on cloud security rules.',
    },
    {
      id: 'perf_seed_4',
      recordedBy: uid,
      studentName: 'Nadia Al-Mansoor',
      studentCode: 'STU-204',
      cohort: 'Cohort Beta',
      subject: 'Applied Data Analytics',
      term: 'Fall 2026',
      attendanceRate: 98,
      assessmentScore: 95,
      projectScore: 96,
      overallGrade: 'A+',
      status: 'excelling',
      remarks: 'Top cohort score on experiment design.',
    },
  ];

  for (const item of perfSeeds) {
    batch.set(doc(db, 'studentPerformance', item.id), {
      ...item,
      workspaceId: WORKSPACE_ID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const salesSeeds = [
    {
      id: 'sale_seed_1',
      createdBy: uid,
      invoiceNumber: 'INV-2026-101',
      clientName: 'Nordic Maritime Academy',
      clientCountry: 'Germany',
      itemDescription: 'Enterprise Cohort Training License (25 Seats)',
      category: 'training',
      quantity: 25,
      unitPrice: 180,
      currency: 'EUR',
      fxRateToBase: 1.086957,
      baseCurrency: 'USD',
      amountOriginal: 4500,
      amountBase: 4891.31,
      paymentMethod: 'wire_transfer',
      paymentStatus: 'paid',
      transactionDate: today,
    },
    {
      id: 'sale_seed_2',
      createdBy: uid,
      invoiceNumber: 'INV-2026-102',
      clientName: 'Bosphorus Tech Studio',
      clientCountry: 'Turkey',
      itemDescription: 'Curriculum Advisory & Operations Retainer',
      category: 'consulting',
      quantity: 1,
      unitPrice: 85000,
      currency: 'TRY',
      fxRateToBase: 0.029028,
      baseCurrency: 'USD',
      amountOriginal: 85000,
      amountBase: 2467.38,
      paymentMethod: 'wise',
      paymentStatus: 'paid',
      transactionDate: today,
    },
    {
      id: 'sale_seed_3',
      createdBy: uid,
      invoiceNumber: 'INV-2026-103',
      clientName: 'Thames Executive Learning',
      clientCountry: 'United Kingdom',
      itemDescription: 'Fall Executive Tuition Package',
      category: 'tuition',
      quantity: 3,
      unitPrice: 1250,
      currency: 'GBP',
      fxRateToBase: 1.265823,
      baseCurrency: 'USD',
      amountOriginal: 3750,
      amountBase: 4746.84,
      paymentMethod: 'card',
      paymentStatus: 'pending',
      transactionDate: today,
    },
  ];

  for (const item of salesSeeds) {
    batch.set(doc(db, 'salesTransactions', item.id), {
      ...item,
      workspaceId: WORKSPACE_ID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'notifications', 'notif_seed_1'), {
    recipientRole: 'all',
    recipientId: 'broadcast',
    actorId: uid,
    actorName: displayName,
    type: 'holiday_update',
    title: 'Mavi Workspace Initialized',
    message: 'Attendance, leave approvals, syllabus modules, and multi-currency sales records are live.',
    isRead: false,
    workspaceId: WORKSPACE_ID,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'chatMessages', 'chat_seed_1'), {
    channelId: 'general',
    channelName: 'General Team',
    senderId: uid,
    senderName: displayName,
    senderRole: 'manager',
    senderDepartment: 'Operations',
    text: 'Welcome to Team Chat! Use # General Team or your assigned team channel for quick check-ins, updates, and coordination.',
    workspaceId: WORKSPACE_ID,
    createdAt: serverTimestamp(),
  });

  await batch.commit();
}
