-- TACTICAL AI OFFICE: menambah peran DIRECTOR dan TUTOR. Aditif dan maju.
-- Nilai lama (ADMIN, MEMBER) dan urutannya dipertahankan; DEFAULT tetap 'MEMBER'.
-- Seluruh baris User existing (id, email, passwordHash, role) tidak berubah.
-- Menambah anggota di akhir daftar ENUM MySQL adalah operasi metadata (tanpa menulis ulang data).
-- Wajib: backup + uji pada salinan terisolasi sebelum diterapkan ke database mana pun.

-- AlterTable
ALTER TABLE `User` MODIFY `role` ENUM('ADMIN', 'MEMBER', 'DIRECTOR', 'TUTOR') NOT NULL DEFAULT 'MEMBER';
