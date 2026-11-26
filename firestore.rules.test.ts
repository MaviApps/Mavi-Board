/**
 * Security Rules Verification Spec (Phase 0 TDD)
 * Validates all "Dirty Dozen" adversarial payloads against Firestore rules logic.
 */

export interface DirtyDozenCase {
  id: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'delete';
  actorRole: 'staff' | 'student' | 'unauthenticated';
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 'DD-01-self-promotion-signup',
    collection: 'users/staff_01',
    operation: 'create',
    actorRole: 'staff',
    payload: {
      uid: 'staff_01',
      displayName: 'Rogue Staff',
      role: 'manager',
      department: 'Ops',
      memberCode: 'MAV-999',
      workspaceId: 'mavi-hq'
    },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 'DD-02-role-escalation-update',
    collection: 'users/staff_01',
    operation: 'update',
    actorRole: 'staff',
    payload: { role: 'manager' },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 'DD-03-pii-snooping',
    collection: 'users/other_uid/private/contact',
    operation: 'get',
    actorRole: 'staff',
    payload: {},
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 'DD-04-shadow-field-injection',
    collection: 'attendance/att_01',
    operation: 'create',
    actorRole: 'staff',
    payload: {
      userId: 'staff_01',
      userName: 'Alice',
      memberType: 'staff',
      department: 'Academic',
      date: '2026-11-16',
      loginTime: '09:00',
      logoutTime: '',
      durationMinutes: 0,
      status: 'present',
      notes: '',
      workspaceId: 'mavi-hq',
      isVerified: true
    },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 'DD-05-identity-spoofing',
    collection: 'leaveRequests/req_01',
    operation: 'create',
    actorRole: 'staff',
    payload: {
      userId: 'victim_uid',
      userName: 'Victim',
      department: 'Finance',
      leaveType: 'annual',
      startDate: '2026-11-20',
      endDate: '2026-11-21',
      daysCount: 2,
      reason: 'Spoofed request',
      status: 'pending',
      reviewedBy: '',
      reviewNote: '',
      workspaceId: 'mavi-hq'
    },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 'DD-06-leave-self-approval-create',
    collection: 'leaveRequests/req_02',
    operation: 'create',
    actorRole: 'staff',
    payload: {
      userId: 'staff_01',
      userName: 'Alice',
      department: 'Ops',
      leaveType: 'annual',
      startDate: '2026-11-20',
      endDate: '2026-11-21',
      daysCount: 2,
      reason: 'Vacation',
      status: 'approved',
      reviewedBy: 'Alice',
      reviewNote: 'Auto',
      workspaceId: 'mavi-hq'
    },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 'DD-07-leave-self-approval-update',
    collection: 'leaveRequests/req_03',
    operation: 'update',
    actorRole: 'staff',
    payload: { status: 'approved', reviewedBy: 'Alice' },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 'DD-08-terminal-leave-mutation',
    collection: 'leaveRequests/req_approved',
    operation: 'update',
    actorRole: 'staff',
    payload: { reason: 'Changed after approval' },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 'DD-09-unauthorized-holiday-create',
    collection: 'holidays/hol_01',
    operation: 'create',
    actorRole: 'staff',
    payload: {
      createdBy: 'staff_01',
      title: 'Unauthorized Holiday',
      date: '2026-12-01',
      endDate: '2026-12-01',
      category: 'company',
      appliesTo: 'all',
      notes: 'Test',
      workspaceId: 'mavi-hq'
    },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 'DD-10-timestamp-spoofing',
    collection: 'staffDocuments/doc_01',
    operation: 'create',
    actorRole: 'staff',
    payload: {
      authorId: 'staff_01',
      authorName: 'Alice',
      title: 'Backdated Doc',
      category: 'sop',
      department: 'Ops',
      content: 'Content',
      version: '1.0',
      status: 'draft',
      workspaceId: 'mavi-hq',
      createdAt: '2020-01-01T00:00:00Z'
    },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 'DD-11-string-overflow',
    collection: 'staffDocuments/doc_02',
    operation: 'create',
    actorRole: 'staff',
    payload: {
      authorId: 'staff_01',
      authorName: 'Alice',
      title: 'Overflow',
      category: 'sop',
      department: 'Ops',
      content: 'x'.repeat(12000),
      version: '1.0',
      status: 'draft',
      workspaceId: 'mavi-hq'
    },
    expectedResult: 'PERMISSION_DENIED'
  },
  {
    id: 'DD-12-negative-sales-amount',
    collection: 'salesTransactions/tx_01',
    operation: 'create',
    actorRole: 'staff',
    payload: {
      createdBy: 'staff_01',
      invoiceNumber: 'INV-001',
      clientName: 'Acme Global',
      clientCountry: 'Germany',
      itemDescription: 'Consulting',
      category: 'consulting',
      quantity: 1,
      unitPrice: -500,
      currency: 'EUR',
      fxRateToBase: 0,
      baseCurrency: 'USD',
      amountOriginal: -500,
      amountBase: 0,
      paymentMethod: 'wire_transfer',
      paymentStatus: 'paid',
      transactionDate: '2026-11-16',
      workspaceId: 'mavi-hq'
    },
    expectedResult: 'PERMISSION_DENIED'
  }
];
