-- CreateTable
CREATE TABLE `ExamLivePackage` (
    `id` VARCHAR(191) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExamLiveRoom` (
    `id` VARCHAR(191) NOT NULL,
    `owner` VARCHAR(191) NOT NULL,
    `tutor` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `packageId` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(191) NOT NULL,
    `scheduled` DATETIME(3) NOT NULL,
    `seconds` INTEGER NOT NULL,
    `total` INTEGER NOT NULL,
    `questions` JSON NOT NULL,
    `started` DATETIME(3) NULL,
    `deadline` DATETIME(3) NULL,
    `closed` DATETIME(3) NULL,

    INDEX `ExamLiveRoom_packageId_closed_idx`(`packageId`, `closed`),
    INDEX `ExamLiveRoom_deadline_closed_idx`(`deadline`, `closed`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExamLiveEntry` (
    `roomId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
    `started` DATETIME(3) NULL,
    `finished` DATETIME(3) NULL,
    `answers` JSON NOT NULL,
    `answered` INTEGER NOT NULL DEFAULT 0,
    `correct` INTEGER NULL,
    `score` DOUBLE NULL,
    `version` INTEGER NOT NULL DEFAULT 0,

    INDEX `ExamLiveEntry_userId_idx`(`userId`),
    PRIMARY KEY (`roomId`, `userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ExamLiveEntry` ADD CONSTRAINT `ExamLiveEntry_roomId_fkey` FOREIGN KEY (`roomId`) REFERENCES `ExamLiveRoom`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

