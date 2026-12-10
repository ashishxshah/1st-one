# Brainlyst Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document inside `/users/{userId}` and its subcollections (`private`, `mockTests`, `studySessions`, `todos`, `backlogs`, `chapterProgress`, `customTopics`, `practiceLogs`, `upcomingTests`, `notificationStates`, `aiInsights`) may only be read, listed, created, updated, or deleted when `request.auth != null` and `request.auth.uid == userId`.
2. **Parent Existence Gate**: Subcollection writes require the parent `/users/{userId}` profile document to exist (`exists(/databases/$(database)/documents/users/$(userId))`).
3. **Identity Integrity**: Incoming payloads must include `userId == request.auth.uid`, and `userId` and `createdAt` are immutable after creation.
4. **Strict Keys & Size Bounds**: Every document enforces `hasAll` and `hasOnly` key checks on create, `affectedKeys().hasOnly(...)` on update, and explicit `.size()` bounds on every string and array field.
5. **PII Isolation**: Email and phone numbers are isolated under `/users/{userId}/private/contact` with strict owner-only access and zero list/public access.
6. **Temporal Integrity**: `createdAt` and `updatedAt` timestamps use server-verified `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated read on `/users/{uid}/mockTests/{id}`.
2. Cross-tenant read on `/users/{victimUid}/mockTests/{id}` by authenticated attacker `{attackerUid}`.
3. Cross-tenant list query on `/users/{victimUid}/todos` by authenticated attacker.
4. Identity spoofing on create: creating `/users/{attackerUid}/studySessions/{id}` with `userId: victimUid`.
5. Shadow field injection on create: creating `/users/{uid}/todos/{id}` with an extra `"isAdmin": true` ghost field.
6. Shadow field injection on update: updating `/users/{uid}/todos/{id}` with an unallowlisted field `"role": "admin"`.
7. Type/value poisoning on update: setting `totalMarks: "720"` (string instead of number) or `physicsMarks: 9999` on `/users/{uid}/mockTests/{id}`.
8. Resource poisoning (ID): creating a document with a 300-character invalid ID containing `/$#` characters.
9. Resource poisoning (payload): sending a 50KB `notes` string exceeding `maxLength`.
10. Unbounded array attack: sending >30 items in `chapterPerformance` or >50 items in `revisionDates`.
11. Immutable field mutation: attempting to alter `userId` or `createdAt` during an `update`.
12. PII cross-user access: authenticated non-owner calling `get` or `list` on `/users/{victimUid}/private/contact`.
