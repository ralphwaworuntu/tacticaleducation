import { fileURLToPath, URL } from 'node:url';
import { readdirSync } from 'node:fs';
import { defineConfig, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';
import { publicDemo } from './safety/public-demo.mts';
import { localNetwork, checkEnvFiles, checkBind, filterRedirect } from './safety/local-network.mts';

export default defineConfig(({command, isPreview}) => {
  const net = localNetwork(process.env.TAI_APP_ENV, Object.keys(process.env));
  const root = fileURLToPath(new URL('.', import.meta.url));
  checkEnvFiles(readdirSync(root));
  if (net.staging !== (command === 'build' || !!isPreview)) throw Error('E_CMD_PROFILE');
  const proxy: ProxyOptions = {
    target: net.backend, followRedirects: false, changeOrigin: true,
    configure(server) {
      server.on('proxyRes', res => filterRedirect(res, net.backend));
    },
  };
  const demo = !net.staging && process.env.TAI_PUBLIC_DEMO === '1';
  const local = {
    host: '127.0.0.1', port: net.port, strictPort: true,
    headers: { 'Content-Security-Policy': net.csp },
    proxy: demo ? undefined : { '/api': proxy, '/uploads': proxy, '/socket.io': { ...proxy, ws: true } },
  };
  return {
    root, envDir: false, envPrefix: [],
    define: { 'import.meta.env.TAI_LOCAL_ONLY': true, 'import.meta.env.VITE_API_URL': JSON.stringify(net.staging ? net.backend + '/api/v1' : '') },
    plugins: [react(), demo && publicDemo(), {
      name: 'tai-local-network',
      configResolved(config) {
        for (const options of [config.server, config.preview]) {
          checkBind(options.host, options.port, options.strictPort, net.port);
        }
      },
      transformIndexHtml() {
        return [{tag:'meta', attrs:{'http-equiv':'Content-Security-Policy', content:net.csp}, injectTo:'head-prepend'}];
      },
    }],
    resolve: {alias: {'@':fileURLToPath(new URL('./src', import.meta.url))}},
    server: local, preview: local, build:{
      chunkSizeWarningLimit:750,
      rollupOptions:{input:['index.html','preview-gambar-hilang.html'].map(name => fileURLToPath(new URL(name,import.meta.url)))},
    },
  };
});
