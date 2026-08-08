-- CreateTable
CREATE TABLE `Todo` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `dueDate` DATETIME(3) NULL,
    `status` ENUM('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED') NOT NULL DEFAULT 'NOT_STARTED',
    `priority` ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL DEFAULT 'MEDIUM',
    `recurrenceType` ENUM('DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM') NULL,
    `recurrenceInterval` INTEGER NULL,
    `recurrenceParentId` VARCHAR(191) NULL,
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Todo_status_idx`(`status`),
    INDEX `Todo_priority_idx`(`priority`),
    INDEX `Todo_dueDate_idx`(`dueDate`),
    INDEX `Todo_deletedAt_idx`(`deletedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TodoDependency` (
    `id` VARCHAR(191) NOT NULL,
    `dependentTodoId` VARCHAR(191) NOT NULL,
    `dependencyTodoId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `TodoDependency_dependencyTodoId_idx`(`dependencyTodoId`),
    UNIQUE INDEX `TodoDependency_dependentTodoId_dependencyTodoId_key`(`dependentTodoId`, `dependencyTodoId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `TodoDependency` ADD CONSTRAINT `TodoDependency_dependentTodoId_fkey` FOREIGN KEY (`dependentTodoId`) REFERENCES `Todo`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TodoDependency` ADD CONSTRAINT `TodoDependency_dependencyTodoId_fkey` FOREIGN KEY (`dependencyTodoId`) REFERENCES `Todo`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
