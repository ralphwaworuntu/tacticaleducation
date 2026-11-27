import {
  BoxGeometry, CapsuleGeometry, CylinderGeometry, MeshStandardMaterial, SphereGeometry, TorusGeometry, CanvasTexture,
  type ColorRepresentation, type MeshStandardMaterialParameters, type Texture,
} from 'three';

/** Geometri tunggal bersama. Ukuran diatur lewat scale pada mesh agar memori dan GC kecil. */
export const G = {
  box: new BoxGeometry(1, 1, 1),
  sphere: new SphereGeometry(1, 24, 16),
  sphereLow: new SphereGeometry(1, 10, 8),
  capsule: new CapsuleGeometry(0.5, 1, 4, 10),
  capsuleLow: new CapsuleGeometry(0.5, 1, 2, 6),
  cylinder: new CylinderGeometry(0.5, 0.5, 1, 20),
  cylinderLow: new CylinderGeometry(0.5, 0.5, 1, 8),
  /** Silinder meruncing: radius atas 0.78 dari bawah; dipakai untuk lengan, paha dan betis. */
  taper: new CylinderGeometry(0.5, 0.39, 1, 14),
  torus: new TorusGeometry(0.5, 0.06, 8, 24),
};

const cache = new Map<string, MeshStandardMaterial>();
const textures = new Map<string, Texture>();

/** Material bersama berdasarkan warna dan parameter polos. Jangan dimutasi; buat material sendiri bila perlu. */
export function mat(color: ColorRepresentation, extra: MeshStandardMaterialParameters = {}): MeshStandardMaterial {
  const key = String(color) + JSON.stringify(extra);
  let material = cache.get(key);
  if (!material) {
    material = new MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...extra });
    cache.set(key, material);
  }
  return material;
}

/** Material bertekstur, di-cache dengan kunci unik; texture dibuat sekali lewat factory. */
export function tmat(key: string, make: () => MeshStandardMaterialParameters): MeshStandardMaterial {
  let material = cache.get(`t:${key}`);
  if (!material) {
    material = new MeshStandardMaterial({ roughness: 0.6, metalness: 0.1, ...make() });
    cache.set(`t:${key}`, material);
  }
  return material;
}

/** Texture kanvas bersama (diproduksi sekali per kunci). */
export function canvasTexture(key: string, width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  options: { repeat?: [number, number]; anisotropy?: number } = {}): CanvasTexture {
  const existing = textures.get(key) as CanvasTexture | undefined;
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = 'srgb';
  texture.anisotropy = options.anisotropy ?? 4;
  if (options.repeat) { texture.wrapS = texture.wrapT = 1000; texture.repeat.set(options.repeat[0], options.repeat[1]); }
  textures.set(key, texture);
  return texture;
}

export function registerTexture(key: string, texture: Texture) { textures.set(key, texture); }
export function cachedTexture(key: string) { return textures.get(key); }

/** Lepas memori grafis ketika Virtual AI Office ditutup; seluruhnya dibuat ulang saat dibuka lagi. */
export function releaseGraphics() {
  cache.forEach(material => material.dispose());
  cache.clear();
  textures.forEach(texture => texture.dispose());
  textures.clear();
}
