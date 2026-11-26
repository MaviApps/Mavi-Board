# Deploying This Workspace on Vercel (Any Email ID)

This project is packaged to deploy cleanly on Vercel under any email account (Gmail, Google Workspace, Zoho Mail, or custom domain) with complete client isolation (`VITE_CLIENT_DEPLOYMENT=true`).

## Option A: Generate a Standalone Client Package Folder (CLI)
From the project root, run:

```bash
npm run prepare:client -- \
  --admin-email="admin@clientdomain.com" \
  --brand="Client Workspace" \
  --workspace-id="client-hq" \
  --mode="small_business" \
  --theme="emerald_commerce"
```

This creates a clean, ready-to-deploy folder at `client-packages/client-hq/` containing:
- Scrubbed `firebase-applet-config.json` (no AI Studio credentials)
- Customized `firestore.rules` bound to `admin@clientdomain.com` and `client-hq`
- Clean `package.json`, `vercel.json`, and `.env.example`
- Tailored `VERCEL_DEPLOY.md`

Push that folder to a GitHub repository under your target account (or deploy directly with `npx vercel --prod`).

## Option B: Export Configs Directly from the App (Owner UI)
Sign in as the owner, open **Teams & Access -> Package for Vercel Deployment (Different Email ID)**, enter the target email ID and brand name, and download:
1. `.env.vercel` (import into **Vercel -> Project -> Settings -> Environment Variables**)
2. `firestore.rules` (publish in **Firebase Console -> Firestore -> Rules**)
3. `VERCEL_DEPLOY.md`

## Required Steps on the Target Account
1. **Firebase Project**: Create a Firebase project on the target Google account, enable **Google** and **Email/Password** sign-in methods, and create a **Firestore Database**.
2. **Publish Rules**: Paste the generated `firestore.rules` into Firebase Console -> Firestore -> Rules -> Publish.
3. **Vercel Env Vars**: Import `.env.vercel` into Vercel and fill in the 7 `VITE_FIREBASE_*` keys from Firebase Console -> Project Settings -> Web App.
4. **Authorize Domain**: Add your live `*.vercel.app` (or custom domain) under Firebase Console -> Authentication -> Settings -> Authorized domains.
5. **First Sign-In**: Sign in with the configured `VITE_ADMIN_EMAIL` to automatically bootstrap Admin/Manager access.
