# MockMate Admin

Standalone admin panel for MockMate, connected to the **same Firebase Firestore database** as your main MockMate app. It does not modify the main app — it's a separate Next.js project that talks to the same backend.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in:
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` — **copy these exact values from your main MockMate app's `.env.local`**. This is what connects the two projects to the same database.
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD` — the login credentials for this admin panel.
   - `ADMIN_SESSION_SECRET` — a random string to sign the session cookie. Generate one with:
     ```bash
     openssl rand -hex 32
     ```

3. Run the dev server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) (or a different port if your main app is already using 3000), log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## What it does

- **Login** — simple email/password gate (not the Firebase Auth used by end users; this is a separate admin-only credential pair, per the security note about protecting the admin panel).
- **Dashboard** — shows live counts (users, interviews, feedback) pulled straight from Firestore, plus the 10 most recent interviews.
- **Broadcast Notification** — send a notification (new interview, festival offer, app update, or custom announcement) to every user in the `users` collection. This writes to the same `notifications` collection your main app's `NotificationBell` reads from, so users see it immediately.

## Connecting more operations

Add new admin actions in `lib/operations.ts` (talks directly to the shared Firestore via `lib/firebase-admin.ts`), then expose them through a new route in `app/api/` and a page/component under `app/dashboard/`.
