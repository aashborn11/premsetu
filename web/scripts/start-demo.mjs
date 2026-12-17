// npm run start:demo — the production build with the in-memory demo database (what the
// public demo on Vercel runs). Run `npx next build` first. Data resets on every start.
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = process.env.PORT ?? '3000';
const child = spawn(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', port], {
  cwd: root,
  stdio: 'inherit',
  env: {
    ...process.env,
    PREMSETU_MODE: 'local',
    PREMSETU_DEMO: '1',
    DATABASE_URL: 'pglite',
    SESSION_SECRET: process.env.SESSION_SECRET ?? 'demo-only-secret-not-for-real-members-0123456789',
    SITE_URL: process.env.SITE_URL ?? `http://localhost:${port}`,
    PAYMENT_PROVIDER: 'mock',
    // A UPI ID no bank handles (no app has the handle notarealbank), so nobody can pay it by mistake.
    UPI_ID: 'premsetu.demo@notarealbank',
    ADMIN_EMAIL: 'admin@premsetu.test',
  },
});
const stop = () => child.kill();
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
child.on('exit', (c) => process.exit(c ?? 0));
