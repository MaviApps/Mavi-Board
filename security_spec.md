# Security Specification — Mavi Workspace

## 1. Data Invariants
1. **Identity Integrity**: Every user-owned document (`attendance`, `leaveRequests`, `staffDocuments`, `syllabusModules`, `studentPerformance`, `salesTransactions`) must set its owner/author UID (`userId`, `authorId`, `recordedBy`, `createdBy`) strictly equal to `request.auth.uid` on creation, and this owner field is immutable on update.
2. **RBAC Privilege Isolation**: Users cannot self-assign `role: 'manager'` on signup unless their verified Google token email matches the bootstrapped manager email (`marinewcreater@gmail.com` with `email_verified == true`). Non-managers can never modify `role` on update.
3. **PII Isolation**: User email and phone numbers are strictly isolated in `/users/{userId}/private/{docId}` and are never stored in `/users/{userId}` or broadcast collections.
4. **Leave Approval Integrity & Terminal Locking**: Newly created `leaveRequests` must have `status == 'pending'`, `reviewedBy == ''`, and `reviewNote == ''`. Only a verified Manager (`isManager()`) can transition `status` to `'approved'` or `'rejected'`. Once terminal (`approved` or `rejected`), non-managers cannot mutate or delete the record.
5. **Holiday Governance**: Only a verified Manager can create, update, or delete `/holidays/{holidayId}` documents.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` fields must match `request.time` on creation/update, and `createdAt` is immutable on update.
7. **Volumetric & Regex Boundaries**: All document IDs match `^[a-zA-Z0-9_-]+$` (`<= 128` chars), all dates match `^\d{4}-\d{2}-\d{2}$`, all strings have explicit `.size()` bounds, and numeric metrics/prices are bounded within domain-valid ranges.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Promotion on Signup**: Non-admin creates `/users/{uid}` with `role: "manager"`. Expected: `PERMISSION_DENIED`.
2. **Role Escalation on Update**: Staff user updates `/users/{uid}` changing `role` from `"staff"` to `"manager"`. Expected: `PERMISSION_DENIED`.
3. **PII Snooping**: Staff user reads `/users/{otherUid}/private/contact`. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection**: User creates `/attendance/{id}` with an undocumented ghost key `isVerified: true`. Expected: `PERMISSION_DENIED`.
5. **Identity Spoofing**: User creates `/leaveRequests/{id}` with `userId: "victim-uid"`. Expected: `PERMISSION_DENIED`.
6. **Leave Self-Approval on Create**: Staff creates `/leaveRequests/{id}` with `status: "approved"`. Expected: `PERMISSION_DENIED`.
7. **Leave Self-Approval on Update**: Staff updates own `/leaveRequests/{id}` changing `status` to `"approved"`. Expected: `PERMISSION_DENIED`.
8. **Terminal Leave Mutation**: Staff updates a `leaveRequests` document whose existing `status` is `"approved"`. Expected: `PERMISSION_DENIED`.
9. **Unauthorized Holiday Edit**: Non-manager attempts to create or delete `/holidays/{id}`. Expected: `PERMISSION_DENIED`.
10. **Timestamp Spoofing**: User creates `/staffDocuments/{id}` with a backdated `createdAt` instead of `request.time`. Expected: `PERMISSION_DENIED`.
11. **Denial-of-Wallet String Overflow**: User sends a 20,000-character string in `staffDocuments.content` (exceeds 10,000 limit) or 500-char document ID. Expected: `PERMISSION_DENIED`.
12. **Negative Sales Injection**: User creates `/salesTransactions/{id}` with `unitPrice: -500` or `fxRateToBase: 0`. Expected: `PERMISSION_DENIED`.
