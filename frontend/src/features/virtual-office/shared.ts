import {
  BoxGeometry, CapsuleGeometry, CylinderGeometry, MeshStandardMaterial, SphereGeometry, TorusGeometry,
  type ColorRepresentation, type MeshStandardMaterialParameters,
} from 'three';

/** Geometri tunggal bersama. Ukuran diatur lewat scale pada mesh agar memori dan GC kecil. */
export const G = {
  box: new BoxGeometry(1, 1, 1),
  sphere: new SphereGeometry(1, 20, 14),
  sphereLow: new SphereGeometry(1, 10, 8),
  capsule: new CapsuleGeometry(0.5, 1, 4, 10),
  capsuleLow: new CapsuleGeometry(0.5, 1, 2, 6),
  cylinder: new CylinderGeometry(0.5, 0.5, 1, 16),
  cylinderLow: new CylinderGeometry(0.5, 0.5, 1, 8),
  torus: new TorusGeometry(0.5, 0.06, 8, 24),
};

const cache = new Map<string, MeshStandardMaterial>();

/** Material bersama berdasarkan warna dan parameter. Jangan dimutasi; buat material sendiri bila perlu. */
export function mat(color: ColorRepresentation, extra: MeshStandardMaterialParameters = {}): MeshStandardMaterial {
  const key = String(color) + JSON.stringify(extra);
  let material = cache.get(key);
  if (!material) {
    material = new MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...extra });
    cache.set(key, material);
  }
  return material;
}
