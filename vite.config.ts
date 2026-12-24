import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Dev only: serves the public pages the way the build writes them, and the app shell for /admin, /cancel and /staff. */
function pagesInDev(): Plugin {
  return {
    name: 'prime-shifa-pages',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (req.method !== 'GET' || !(req.headers.accept ?? '').includes('text/html') || /\.\w+$/.test(url.pathname)) return next();
        try {
          const { renderPath } = (await server.ssrLoadModule('/src/site/render.tsx')) as typeof import('./src/site/render');
          const path = url.pathname.replace(/\/+$/, '') || '/';
          const assets = { site: '/src/site/site.ts', app: '/src/app/main.tsx', css: ['/src/site/site.css'], appCss: ['/src/app/app.css'], urduCss: ['/src/site/urdu.css'], fonts: [] };
          const isApp = /^\/(admin|cancel|staff\/.+)$/.test(path);
          const page = renderPath(isApp ? '/app' : path, 'http://localhost:5173', assets);
          res.statusCode = page ? 200 : 404;
          res.setHeader('Content-Type', 'text/html');
          res.end(await server.transformIndexHtml(url.pathname, page ?? renderPath('/404', 'http://localhost:5173', assets)!));
        } catch (e) {
          server.ssrFixStacktrace(e as Error);
          next(e);
        }
      });
    },
  };
}

export default defineConfig(({ mode, isSsrBuild }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), pagesInDev()],
    appType: 'custom',
    define: { __SITE_URL__: JSON.stringify(env.VITE_SITE_URL ?? '') },
    build: isSsrBuild ? { outDir: 'dist-ssr', copyPublicDir: false } : { manifest: true, rollupOptions: { input: { site: 'src/site/site.ts', urdu: 'src/site/urdu.ts', app: 'src/app/main.tsx' } } },
  };
});
