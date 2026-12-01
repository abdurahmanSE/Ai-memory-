# AI Memory — Security Specification (Phase 0)

## 1. Data Invariants

1. **Private Ownership**: Every document in `/users/{userId}` and `/memories/{memoryId}` belongs strictly to a single authenticated, email-verified user (`request.auth.uid`). No memory or profile is publicly readable or listable by other users.
2. **Referential Consistency**: A memory document in `/memories/{memoryId}` can only be created if the owner's `/users/{request.auth.uid}` profile exists.
3. **Immutable Identity & Timestamps**: `userId` and `createdAt` are immutable after document creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **Strict Field Boundaries**: Every string field enforces explicit `.size()` min/max bounds matching `firebase-blueprint.json` (`title` 2..120, `description` 5..2000, `location` 0..80, `aiSummary` 0..500, `aiMood` 0..40, `bio` 0..200). Enum fields (`category`, `aiStatus`, `themePreference`) enforce strict allowlists. `keywords` is strictly bounded to `<= 10` elements with type and length validation. `imageUrl` only permits empty string or a safe `/api/uploads/<id>.<ext>` path.
5. **No Shadow Fields**: Both `create` (`hasAll` + `hasOnly`) and `update` (`affectedKeys().hasOnly`) reject any undeclared keys.
6. **Secure List Enforcement**: `/users` forbids `list` entirely. `/memories` enforces `resource.data.userId == request.auth.uid` directly in the `allow list` rule.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Memory Read**: Unauthenticated client attempts `get` or `list` on `/memories`. Expected: `PERMISSION_DENIED`.
2. **Cross-User Profile PII Read**: User B attempts `get` on `/users/userA`. Expected: `PERMISSION_DENIED`.
3. **Cross-User Memory List**: User B attempts `list` on `/memories` without filtering by `userId == userB` (or filtering by `userId == userA`). Expected: `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User B creates `/memories/mem1` with `userId: "userA"`. Expected: `PERMISSION_DENIED`.
5. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create a memory. Expected: `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection**: User A creates or updates a memory or profile including `"isAdmin": true` or `"isPublic": true`. Expected: `PERMISSION_DENIED`.
7. **Owner Reassignment on Update**: User A updates their memory and changes `userId` to `"userB"`. Expected: `PERMISSION_DENIED`.
8. **Immutable Timestamp Tampering**: User A updates their memory and modifies `createdAt` or sets `updatedAt` to a client-forged timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
9. **Resource Poisoning via Oversized Description or Location**: User A submits a `description` exceeding 2000 characters, `location` exceeding 80 characters, or `bio` exceeding 200 characters. Expected: `PERMISSION_DENIED`.
10. **ID Poisoning via Malformed Document ID**: User A attempts to create `/memories/../../evil$id` or an ID > 128 chars. Expected: `PERMISSION_DENIED`.
11. **Array & Enum Poisoning**: User A submits 11 keywords, a non-string keyword element `[123]`, an invalid `category`, or an invalid `themePreference`. Expected: `PERMISSION_DENIED`.
12. **Malicious Image URL Scheme Injection**: User A submits `imageUrl: "javascript:alert(1)"` or `"https://evil.example/x.png"`. Expected: `PERMISSION_DENIED`.
