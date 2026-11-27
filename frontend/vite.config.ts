import { fileURLToPath, URL } from 'node:url';
import { readdirSync } from 'node:fs';
import { defineConfig, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';
import { localNetwork, allowedLocation } from './safety/local-network.mts';

export default defineConfig(({command, isPreview}) => {
  const net = localNetwork(process.env.TAI_APP_ENV, Object.keys(process.env));
  const root = fileURLToPath(new URL('.', import.meta.url));
  if (readdirSync(root).some(name => /^\.env(?:$|\.)/i.test(name) && name !== '.env.example')) throw Error('E_REPO_ENV');
  if (net.staging !== (command === 'build' || !!isPreview)) throw Error('E_CMD_PROFILE');
  const proxy: ProxyOptions = {
    target: net.backend, followRedirects: false, changeOrigin: true,
    configure(server) {
      server.on('proxyRes', res => {
        if (res.headers.location && !allowedLocation(res.headers.location, net.backend)) {
          delete res.headers.location;
          res.statusCode = 502;
        }
      });
    },
  };
  const local = {
    host: '127.0.0.1', port: net.port, strictPort: true,
    headers: { 'Content-Security-Policy': net.csp },
    proxy: { '/api': proxy, '/uploads': proxy, '/socket.io': { ...proxy, ws: true } },
  };
  return {
    root, envDir: false, envPrefix: 'TAI_UNUSED_PUBLIC_',
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify(net.staging ? net.backend + '/api/v1' : '') },
    plugins: [react(), {
      name: 'tai-local-network',
      configResolved(config) {
        for (const options of [config.server, config.preview]) {
          if (options.host !== local.host || options.port !== net.port || !options.strictPort) throw Error('E_BIND');
        }
      },
      transformIndexHtml() {
        return [{tag:'meta', attrs:{'http-equiv':'Content-Security-Policy', content:net.csp}, injectTo:'head-prepend'}];
      },
    }],
    resolve: {alias: {'@':fileURLToPath(new URL('./src', import.meta.url))}},
    server: local, preview: local, build:{chunkSizeWarningLimit:750},
  };
});
