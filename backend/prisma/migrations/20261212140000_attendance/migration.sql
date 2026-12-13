-- CreateTable
CREATE TABLE `AttendanceStudent` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `nameKey` VARCHAR(191) NOT NULL,
    `ordinal` INTEGER NOT NULL DEFAULT 1,

    UNIQUE INDEX `AttendanceStudent_nameKey_ordinal_key`(`nameKey`, `ordinal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttendanceTeacher` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttendanceSubject` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `combined` BOOLEAN NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttendanceMeeting` (
    `id` VARCHAR(191) NOT NULL,
    `date` CHAR(10) NOT NULL,
    `subjectId` VARCHAR(191) NOT NULL,
    `subjectName` VARCHAR(191) NOT NULL,
    `combined` BOOLEAN NOT NULL,
    `closed` BOOLEAN NOT NULL DEFAULT false,
    `version` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `AttendanceMeeting_date_subjectId_key`(`date`, `subjectId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttendanceEntry` (
    `meetingId` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'Belum diabsen',
    `slot` INTEGER NULL,
    `note` VARCHAR(191) NOT NULL DEFAULT '',

    PRIMARY KEY (`meetingId`, `studentId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttendanceSession` (
    `meetingId` VARCHAR(191) NOT NULL,
    `slot` INTEGER NOT NULL,
    `teacherId` VARCHAR(191) NOT NULL,
    `teacherName` VARCHAR(191) NOT NULL,
    `actorName` VARCHAR(191) NOT NULL,
    `savedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`meetingId`, `slot`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttendanceChange` (
    `id` VARCHAR(191) NOT NULL,
    `meetingId` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(191) NOT NULL,
    `actorName` VARCHAR(191) NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `details` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AttendanceChange_meetingId_createdAt_idx`(`meetingId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AttendanceMeeting` ADD CONSTRAINT `AttendanceMeeting_subjectId_fkey` FOREIGN KEY (`subjectId`) REFERENCES `AttendanceSubject`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceEntry` ADD CONSTRAINT `AttendanceEntry_meetingId_fkey` FOREIGN KEY (`meetingId`) REFERENCES `AttendanceMeeting`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceEntry` ADD CONSTRAINT `AttendanceEntry_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `AttendanceStudent`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceSession` ADD CONSTRAINT `AttendanceSession_meetingId_fkey` FOREIGN KEY (`meetingId`) REFERENCES `AttendanceMeeting`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceChange` ADD CONSTRAINT `AttendanceChange_meetingId_fkey` FOREIGN KEY (`meetingId`) REFERENCES `AttendanceMeeting`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO AttendanceSubject (id,name,combined) VALUES
('jasmani','Jasmani',1),('renang','Renang',1),('wawasan','Wawasan Kebangsaan',0),('pengetahuan','Pengetahuan Umum',0),('inggris','Bahasa Inggris',0),('numerik','Penalaran Numerik',0),('komputer','Komputer',0),('psikologi','Psikologi',0);
