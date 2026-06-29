# Security Spec for Translator Pro

## Data Invariants
1. A user can only access their own history subcollection: `/users/{userId}/history/{historyId}`.
2. The `userId` in the document must match the `userId` in the path and `request.auth.uid`.
3. `id` must be a valid string, matching the path `historyId`.
4. `sourceText` and `translatedText` must be strings up to 5000 characters.
5. `sourceLang` and `targetLang` must be short strings up to 10 characters.
6. `timestamp` must be a number.
7. `isFavorite` must be a boolean (optional).

## Dirty Dozen Payloads
1. Unauthorized read (no auth).
2. Read someone else's history.
3. Write to someone else's history.
4. Create history item with wrong `userId`.
5. Create history item with excessive string length for `sourceText`.
6. Update history item changing `userId`.
7. Update history item with wrong type for `isFavorite`.
8. Create history item missing required fields.
9. Delete someone else's history.
10. Create history item with a non-matching `id` vs path `historyId`.
11. Update history item changing `id`.
12. List queries without where clause matching `request.auth.uid`.
