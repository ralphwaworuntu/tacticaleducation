import { API_BASE_ORIGIN } from './api';
import { localTarget } from './local-target';

export function localHref(value: string | null | undefined) {
  return localTarget(value, window.location.origin, API_BASE_ORIGIN);
}

const ABSOLUTE_PATTERN = /^(?:https?:)?\/\//i;

function isAbsolutePath(value: string) {
  return value.startsWith('blob:') || value.startsWith('data:') || ABSOLUTE_PATTERN.test(value);
}

export function getAssetUrl(path?: string | null) {
  if (!path) {
    return '';
  }
  if (isAbsolutePath(path)) {
    if (/^data:image\/(?:png|jpeg|gif|webp|avif);base64,/i.test(path)) return path;
    if (path.startsWith('blob:' + window.location.origin + '/')) return path;
    return localHref(path) ?? '';
  }
  if (path === '/Logo_tactical.png') return path;
  return localHref(`${API_BASE_ORIGIN}${path}`) ?? '';
}
