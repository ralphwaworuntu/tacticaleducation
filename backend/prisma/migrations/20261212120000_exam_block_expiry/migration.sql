ALTER TABLE ExamBlock
  MODIFY code VARCHAR(191) NULL,
  ADD COLUMN expiresAt DATETIME(3) NULL,
  ADD COLUMN resolution VARCHAR(191) NULL;

UPDATE ExamBlock SET expiresAt = DATE_SUB(DATE_ADD(DATE_ADD(blockedAt, INTERVAL 7 HOUR), INTERVAL 1 MONTH), INTERVAL 7 HOUR);
UPDATE ExamBlock SET code = NULL WHERE resolvedAt IS NOT NULL;
UPDATE ExamBlock SET code = NULL, resolution = 'AUTO', resolvedAt = expiresAt WHERE resolvedAt IS NULL AND expiresAt <= UTC_TIMESTAMP(3);

ALTER TABLE ExamBlock MODIFY expiresAt DATETIME(3) NOT NULL,
  ADD INDEX ExamBlock_resolvedAt_expiresAt_idx (resolvedAt, expiresAt);
