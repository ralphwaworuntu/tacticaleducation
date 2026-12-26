ALTER TABLE ExamLiveRoom
  ADD COLUMN sessionNumber INTEGER NULL,
  ADD COLUMN previousId VARCHAR(191) NULL,
  ADD COLUMN releasedAt DATETIME(3) NULL;

UPDATE ExamLiveRoom r
JOIN (SELECT id, ROW_NUMBER() OVER (PARTITION BY packageId ORDER BY id) AS n FROM ExamLiveRoom) numbered
ON numbered.id = r.id
SET r.sessionNumber = numbered.n, r.releasedAt = r.closed;

ALTER TABLE ExamLiveRoom
  MODIFY sessionNumber INTEGER NOT NULL,
  ADD UNIQUE INDEX ExamLiveRoom_packageId_sessionNumber_key(packageId,sessionNumber),
  ADD UNIQUE INDEX ExamLiveRoom_previousId_key(previousId);
