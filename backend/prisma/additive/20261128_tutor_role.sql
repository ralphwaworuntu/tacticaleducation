-- TAI additive change: peran TUTOR (Portal Tutor), melengkapi 20261128_director_role.sql.
-- STATUS: DIUSULKAN, BELUM DITERAPKAN pada database mana pun.
-- Sengaja BUKAN bagian dari backend/prisma/migrations (29 migrasi historis dan manifest tidak diubah).
-- Penerapan memerlukan paket migrasi tersendiri (pre-migration gate, backup, operator terbatas).
-- Aman diulang: MODIFY enum dengan nilai superset tidak mengubah data existing.
ALTER TABLE `User`
  MODIFY `role` ENUM('ADMIN', 'MEMBER', 'DIRECTOR', 'TUTOR') NOT NULL DEFAULT 'MEMBER';
