import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  // EdgeOne limits each variable to 1,000 characters. Only join a public anon key.
  const { CLOUDBASE_PUBLISHABLE_KEY_1: first, CLOUDBASE_PUBLISHABLE_KEY_2: second } = process.env;
  if (!process.env.VITE_CLOUDBASE_ACCESS_KEY && (first || second)) {
    if (!first || !second) throw new Error('Incomplete CloudBase publishable key');
    const key = first.trim() + second.trim();
    const claims = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString());
    if (claims.role !== 'anon' || claims.is_system_admin || !claims.project_id ||
        claims.project_id !== process.env.VITE_CLOUDBASE_ENV_ID) {
      throw new Error('Expected a CloudBase anonymous key for this environment');
    }
    // Only publish after this origin is allowed and email sign-up is enabled.
    if (process.env.CLOUDBASE_WEB_READY === 'true') {
      process.env.VITE_CLOUDBASE_ACCESS_KEY = key;
    }
  }
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/*-firebase-adminsdk-*.json', '**/init_firebase.js', '**/firebase-debug*.log'],
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
