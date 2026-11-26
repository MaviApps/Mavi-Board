import rawRulesTemplate from '../../firestore.rules?raw';
import type { BusinessType, ThemePreset } from '../types/workspace';

export interface ClientPackageOptions {
  brandName: string;
  adminEmail: string;
  workspaceId: string;
  businessType: BusinessType;
  themePreset: ThemePreset;
  showMiniGuardian: boolean;
  firebaseProjectId?: string;
  firebaseDatabaseId?: string;
}

export function sanitizeWorkspaceSlug(value: string): string {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  return slug || 'client-hq';
}

export function generateClientEnvFile(opts: ClientPackageOptions): string {
  const adminEmail = opts.adminEmail.trim().toLowerCase();
  const workspaceId = sanitizeWorkspaceSlug(opts.workspaceId);
  const projectId = (opts.firebaseProjectId || 'YOUR_FIREBASE_PROJECT_ID').trim();
  const dbId = (opts.firebaseDatabaseId || '(default)').trim();

  return `# Vercel Environment Variables for ${opts.brandName}
# Paste or import this file into Vercel -> Project -> Settings -> Environment Variables

# 1. Client Deployment Isolation & Admin Identity
VITE_CLIENT_DEPLOYMENT="true"
VITE_ADMIN_EMAIL="${adminEmail}"
VITE_WORKSPACE_ID="${workspaceId}"
VITE_DEFAULT_BRAND_NAME="${opts.brandName.replace(/"/g, '\\"')}"
VITE_DEFAULT_BUSINESS_TYPE="${opts.businessType}"
VITE_DEFAULT_THEME_PRESET="${opts.themePreset}"
VITE_SHOW_MINI_GUARDIAN="${opts.showMiniGuardian ? 'true' : 'false'}"

# 2. Target Firebase Web App Configuration (from Firebase Console -> Project Settings -> Web App)
VITE_FIREBASE_API_KEY="YOUR_FIREBASE_API_KEY"
VITE_FIREBASE_AUTH_DOMAIN="${projectId}.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="${projectId}"
VITE_FIREBASE_STORAGE_BUCKET="${projectId}.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="YOUR_MESSAGING_SENDER_ID"
VITE_FIREBASE_APP_ID="YOUR_FIREBASE_APP_ID"
VITE_FIREBASE_DATABASE_ID="${dbId}"
`;
}

export function generateClientFirestoreRules(opts: ClientPackageOptions): string {
  const adminEmail = opts.adminEmail.trim().toLowerCase().replace(/'/g, '');
  const workspaceId = sanitizeWorkspaceSlug(opts.workspaceId);

  return rawRulesTemplate
    .replaceAll('marinewcreater@gmail.com', adminEmail)
    .replaceAll('mavi-hq', workspaceId);
}

export function generateClientDeployGuide(opts: ClientPackageOptions): string {
  const adminEmail = opts.adminEmail.trim().toLowerCase();
  const workspaceId = sanitizeWorkspaceSlug(opts.workspaceId);

  return `# ${opts.brandName} — Vercel Deployment Guide

This package is configured for independent deployment under **${adminEmail}** with zero Mavi commercial/reseller panels exposed.

## Package Configuration
- **Brand Name**: ${opts.brandName}
- **Primary Admin Email**: \`${adminEmail}\`
- **Workspace ID**: \`${workspaceId}\`
- **Edition Mode**: \`${opts.businessType}\`
- **Default Theme**: \`${opts.themePreset}\`

---

## Step 1: Create a Firebase Project (Under Your Target Account)
1. Sign in to [Firebase Console](https://console.firebase.google.com/) with your desired Google account (you can invite **${adminEmail}** or use the client's account).
2. Click **Add Project** and create a new project.
3. Enable **Authentication** -> **Sign-in method**:
   - Enable **Google** (for Gmail / Google Workspace logins).
   - Enable **Email/Password** (for Zoho Mail, Outlook, or custom domain logins).
4. Enable **Firestore Database** -> Create database in Production Mode.
5. Paste the downloaded \`firestore.rules\` into **Firestore -> Rules** and click **Publish**.
6. Go to **Project Settings -> General -> Your apps -> Add Web App** and copy the config values.

---

## Step 2: Deploy to Vercel (Under Any Email Account)
1. Push this package folder to a new GitHub / GitLab / Bitbucket repository (or use \`npx vercel --prod\`).
2. Sign in to [Vercel](https://vercel.com/) with your target email account and click **Add New Project**.
3. Import the repository. Framework Preset: **Vite**, Build Command: \`npm run build\`, Output Directory: \`dist\`.
4. Open **Settings -> Environment Variables** and import the downloaded \`.env.vercel\` file (replacing the \`YOUR_FIREBASE_*\` placeholders with values from Step 1).
5. Click **Deploy**.

---

## Step 3: Authorize Your Vercel Domain in Firebase
1. Copy your live Vercel URL (e.g., \`https://${workspaceId}.vercel.app\` or custom domain).
2. In Firebase Console -> **Authentication -> Settings -> Authorized domains**, click **Add domain** and paste your Vercel domain.
3. Visit your live site and sign in with **${adminEmail}** — you will automatically receive full Admin/Manager access!

---

## Optional: CLI Package Export
From the repository root, you can also generate a clean standalone client folder anytime via:

\`\`\`bash
npm run prepare:client -- --admin-email="${adminEmail}" --brand="${opts.brandName}" --workspace-id="${workspaceId}" --mode="${opts.businessType}" --theme="${opts.themePreset}"
\`\`\`
`;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
