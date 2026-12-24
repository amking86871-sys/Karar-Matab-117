import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

function pickHighestVersion(a: string, b: string): string {
  const parse = (v: string) =>
    (v || '')
      .replace(/^v/i, '')
      .split(/[.-]/)
      .map((n) => Number.parseInt(n, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < Math.max(pa.length, pb.length, 3); i += 1) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x > y) return a;
    if (y > x) return b;
  }
  return a;
}

function readAppVersion(): string {
  if (process.env.VITE_APP_VERSION && process.env.VITE_APP_VERSION.trim()) {
    return process.env.VITE_APP_VERSION.trim().replace(/^v/i, '');
  }
  let best = '1.1.1';
  try {
    const pkgPath = path.resolve(__dirname, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as { version?: string };
    if (pkg.version && pkg.version !== '0.0.0') {
      best = pickHighestVersion(best, pkg.version.trim().replace(/^v/i, ''));
    }
  } catch {
    // ignore read failure
  }
  try {
    const versionJsonPath = path.resolve(__dirname, 'public', 'version.json');
    const meta = JSON.parse(fs.readFileSync(versionJsonPath, 'utf-8')) as { version?: string };
    if (meta.version) {
      best = pickHighestVersion(best, meta.version.trim().replace(/^v/i, ''));
    }
  } catch {
    // ignore read failure
  }
  return best;
}

export default defineConfig(() => {
  const appVersion = readAppVersion();
  const buildTime = new Date().toISOString();

  return {
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
      __APP_BUILD_TIME__: JSON.stringify(buildTime),
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: [
          'favicon.ico',
          'favicon-round.png',
          'apple-touch-icon.png',
          'icon.svg',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'version.json',
        ],
        manifest: {
          id: '/',
          name: 'Karar Matab — Pure Unani Herbal Care',
          short_name: 'Karar Matab',
          description:
            '100% Pure Unani Herbal Care. Pure Hikmat, Proven Relief — Shop herbal formulations, bundle deals, custom herbal baskets, and natural remedies.',
          theme_color: '#054223',
          background_color: '#054223',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          categories: ['health', 'shopping', 'wellness'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        },
        devOptions: {
          // Avoid VitePWA calling import.meta.hot.send when HMR is disabled.
          enabled: process.env.DISABLE_HMR !== 'true',
          type: 'module',
          navigateFallback: 'index.html',
        },
      }),
      // Generates version.json for automatic new-build detection across installed PWAs
      {
        name: 'emit-pwa-version-json',
        buildStart() {
          const payload = JSON.stringify(
            {
              version: appVersion,
              buildTime,
              appName: 'Karar Matab',
            },
            null,
            2
          );
          const publicDir = path.resolve(__dirname, 'public');
          fs.mkdirSync(publicDir, { recursive: true });
          fs.writeFileSync(path.join(publicDir, 'version.json'), payload, 'utf-8');
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) return;
          const payload = JSON.stringify(
            {
              version: appVersion,
              buildTime,
              appName: 'Karar Matab',
            },
            null,
            2
          );
          fs.writeFileSync(path.join(distDir, 'version.json'), payload, 'utf-8');
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
