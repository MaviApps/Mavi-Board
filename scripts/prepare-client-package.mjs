#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const result = {};
  for (const arg of argv) {
    if (!arg.startsWith('--')) continue;
    const eqIndex = arg.indexOf('=');
    if (eqIndex === -1) {
      result[arg.slice(2)] = 'true';
    } else {
      result[arg.slice(2, eqIndex)] = arg.slice(eqIndex + 1);
    }
  }
  return result;
}

function slugify(val, fallback) {
  const slug = String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  return slug || fallback;
}

const args = parseArgs(process.argv.slice(2));

const adminEmail = (args['admin-email'] || process.env.VITE_ADMIN_EMAIL || '').trim().toLowerCase();
if (!adminEmail || !adminEmail.includes('@')) {
  console.error(
    'Usage: npm run prepare:client -- --admin-email="admin@clientdomain.com" --brand="Client Workspace" [--workspace-id="client-hq"] [--mode="small_business|educational_institute"] [--theme="emerald_commerce|mavi_guardian|royal_cobalt|obsidian_slate"] [--show-mini="true|false"]'
  );
  process.exit(1);
}

const brandName = (args.brand || 'Client Workspace').trim();
const workspaceId = slugify(args['workspace-id'] || brandName, 'client-hq');
const businessType =
  args.mode === 'small_business' ? 'small_business' : 'educational_institute';
const themePreset =
  args.theme ||
  (businessType === 'small_business' ? 'emerald_commerce' : 'mavi_guardian');
const showMiniGuardian = args['show-mini'] !== 'false';
const outDir = path.resolve(ROOT, args.out || `client-packages/${workspaceId}`);

if (fs.existsSync(outDir)) {
  fs.rmSync(outDir, { recursive: true, force: true });
}
fs.mkdirSync(outDir, { recursive: true });

// Copy core application files & directories
const copyTargets = [
  'src',
  'public',
  'index.html',
  'tsconfig.json',
  'vite.config.ts',
  'vercel.json',
  'eslint.config.js',
  'firebase-blueprint.json',
  '.gitignore',
];

for (const target of copyTargets) {
  const srcPath = path.join(ROOT, target);
  const destPath = path.join(outDir, target);
  if (fs.existsSync(srcPath)) {
    fs.cpSync(srcPath, destPath, { recursive: true });
  }
}

// Write clean package.json tailored to the client deployment (no AI Studio server deps)
const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const clientPkg = {
  name: workspaceId,
  private: true,
  version: '1.0.0',
  type: 'module',
  scripts: {
    dev: 'vite --port=3000',
    build: 'vite build',
    preview: 'vite preview',
    lint: 'tsc --noEmit',
  },
  dependencies: {
    '@tailwindcss/vite': rootPkg.dependencies['@tailwindcss/vite'],
    '@vitejs/plugin-react': rootPkg.dependencies['@vitejs/plugin-react'],
    firebase: rootPkg.dependencies.firebase,
    jspdf: rootPkg.dependencies.jspdf,
    'jspdf-autotable': rootPkg.dependencies['jspdf-autotable'],
    'lucide-react': rootPkg.dependencies['lucide-react'],
    motion: rootPkg.dependencies.motion,
    react: rootPkg.dependencies.react,
    'react-dom': rootPkg.dependencies['react-dom'],
    recharts: rootPkg.dependencies.recharts,
    vite: rootPkg.dependencies.vite,
  },
  devDependencies: {
    '@types/node': rootPkg.devDependencies['@types/node'],
    '@types/react': rootPkg.devDependencies['@types/react'],
    '@types/react-dom': rootPkg.devDependencies['@types/react-dom'],
    autoprefixer: rootPkg.devDependencies.autoprefixer,
    tailwindcss: rootPkg.devDependencies.tailwindcss,
    typescript: rootPkg.devDependencies.typescript,
  },
};
fs.writeFileSync(path.join(outDir, 'package.json'), `${JSON.stringify(clientPkg, null, 2)}\n`);

// Scrubbed firebase-applet-config.json so the client bundle never points at AI Studio's database
const blankFirebaseConfig = {
  projectId: '',
  appId: '',
  apiKey: '',
  authDomain: '',
  firestoreDatabaseId: '(default)',
  storageBucket: '',
  messagingSenderId: '',
  measurementId: '',
};
fs.writeFileSync(
  path.join(outDir, 'firebase-applet-config.json'),
  `${JSON.stringify(blankFirebaseConfig, null, 2)}\n`
);

// Update index.html title & description for the target client
const htmlPath = path.join(outDir, 'index.html');
if (fs.existsSync(htmlPath)) {
  let html = fs.readFileSync(htmlPath, 'utf8');
  html = html.replace(/<title>.*?<\/title>/, `<title>${brandName}</title>`);
  html = html.replace(
    /content="Mavi Workspace[^"]*"/g,
    `content="${brandName} — Attendance, leave approvals, team chat, and operations workspace."`
  );
  html = html.replace(/property="og:title" content="[^"]*"/, `property="og:title" content="${brandName}"`);
  fs.writeFileSync(htmlPath, html);
}

// Generate customized firestore.rules with target admin email and workspace ID
const rawRules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
const clientRules = rawRules
  .replaceAll('marinewcreater@gmail.com', adminEmail.replace(/'/g, ''))
  .replaceAll('mavi-hq', workspaceId);
fs.writeFileSync(path.join(outDir, 'firestore.rules'), clientRules);

// Generate .env.example ready for Vercel import
const envContent = `# Vercel Environment Variables for ${brandName}
# Copy into Vercel -> Project -> Settings -> Environment Variables

VITE_CLIENT_DEPLOYMENT="true"
VITE_ADMIN_EMAIL="${adminEmail}"
VITE_WORKSPACE_ID="${workspaceId}"
VITE_DEFAULT_BRAND_NAME="${brandName.replace(/"/g, '\\"')}"
VITE_DEFAULT_BUSINESS_TYPE="${businessType}"
VITE_DEFAULT_THEME_PRESET="${themePreset}"
VITE_SHOW_MINI_GUARDIAN="${showMiniGuardian ? 'true' : 'false'}"

# Replace with your Firebase Web App credentials from Firebase Console
VITE_FIREBASE_API_KEY="YOUR_FIREBASE_API_KEY"
VITE_FIREBASE_AUTH_DOMAIN="YOUR_PROJECT_ID.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="YOUR_PROJECT_ID"
VITE_FIREBASE_STORAGE_BUCKET="YOUR_PROJECT_ID.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="YOUR_MESSAGING_SENDER_ID"
VITE_FIREBASE_APP_ID="YOUR_FIREBASE_APP_ID"
VITE_FIREBASE_DATABASE_ID="(default)"
`;
fs.writeFileSync(path.join(outDir, '.env.example'), envContent);

// Write tailored deployment guide
const guide = `# ${brandName} — Standalone Vercel Deployment Package

- **Primary Admin Email**: \`${adminEmail}\`
- **Workspace ID**: \`${workspaceId}\`
- **Business Mode**: \`${businessType}\`
- **Theme Preset**: \`${themePreset}\`
- **Client Mode Isolation**: Enabled (\`VITE_CLIENT_DEPLOYMENT="true"\`)

## Quick Deploy Steps
1. Create a Firebase project under the target Google account, enable **Google** and **Email/Password** in Authentication, and create a **Firestore Database**.
2. Deploy \`firestore.rules\` from this folder in Firebase Console -> Firestore -> Rules.
3. Push this folder to GitHub (or run \`npx vercel --prod\`) using the target Vercel account.
4. Add the environment variables from \`.env.example\` in Vercel -> Settings -> Environment Variables (with the Firebase Web App keys).
5. Add your live Vercel domain to Firebase Console -> Authentication -> Settings -> Authorized domains.
6. Sign in with **${adminEmail}** to initialize your workspace as Admin.
`;
fs.writeFileSync(path.join(outDir, 'VERCEL_DEPLOY.md'), guide);

console.log(`Client Vercel package created successfully at: ${outDir}`);
console.log(`Admin Email: ${adminEmail} | Workspace ID: ${workspaceId} | Mode: ${businessType}`);
