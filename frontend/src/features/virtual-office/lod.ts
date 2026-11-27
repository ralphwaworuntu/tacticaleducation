/**
 * Tingkat detail berdasarkan jarak kamera. Diperbarui sekali per frame oleh CameraRig dan dibaca oleh objek kecil
 * (props, wajah, aksesori) agar detail halus hanya digambar saat terlihat jelas.
 */
export const lod = { distance: 60, near: false };

export function updateLod(distance: number) {
  lod.distance = distance;
  // Histeresis kecil agar tidak berkedip di sekitar ambang.
  lod.near = lod.near ? distance < 36 : distance < 32;
}
