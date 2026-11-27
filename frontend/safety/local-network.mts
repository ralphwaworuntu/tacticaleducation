export function localNetwork(profile: string | undefined, names: string[]) {
  if (profile !== 'local-dev' && profile !== 'local-stg') throw Error('E_ENV_UNKNOWN');
  if (names.some(key => /^VITE_API_URL$/i.test(key))) throw Error('E_VITE_API_URL');
  if (names.some(key => /^(DEV_PROXY_TARGET|API_URL|VITE_.*|HTTP_PROXY|HTTPS_PROXY|ALL_PROXY)$/i.test(key))) {
    throw Error('E_PROXY_TARGET');
  }
  const staging = profile === 'local-stg';
  const backend = 'http://127.0.0.1:' + (staging ? 5002 : 5000);
  const port = staging ? 4173 : 5173;
  const frontend = 'http://127.0.0.1:' + port;
  const csp = [
    "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: " + backend, "font-src 'self' data:",
    "connect-src 'self' " + backend + ' ' + backend.replace('http:', 'ws:') + ' ' + frontend.replace('http:', 'ws:'),
    "worker-src 'none'", "object-src 'none'", "base-uri 'none'", "form-action 'self'",
  ].join('; ');
  return { port, backend, frontend, staging, csp };
}

export function allowedLocation(location: string, backend: string) {
  try {
    const target = new URL(location, backend);
    return target.origin === backend && !target.username && !target.password;
  } catch { return false; }
}

export function checkEnvFiles(names: string[]) {
  if (names.some(name => /^\.env(?:$|\.)/i.test(name) && name !== '.env.example')) throw Error('E_REPO_ENV');
}

export function checkBind(host: unknown, port: number | undefined, strict: boolean | undefined, expected: number) {
  if (host !== '127.0.0.1' || port !== expected || !strict) throw Error('E_BIND');
}

export function filterRedirect(response: {headers:{location?:string}, statusCode?:number | undefined}, backend: string) {
  if (response.headers.location && !allowedLocation(response.headers.location,backend)) {
    delete response.headers.location;
    response.statusCode = 502;
  }
}
