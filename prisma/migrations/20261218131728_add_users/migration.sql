/*
  Warnings:

  - You are about to drop the column `createAt` on the `monitor` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId,url]` on the table `Monitor` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `userId` to the `Monitor` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX `Monitor_url_key` ON `monitor`;

-- AlterTable
ALTER TABLE `monitor` DROP COLUMN `createAt`,
    ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `userId` INTEGER NOT NULL,
    MODIFY `intervalMin` INTEGER NOT NULL DEFAULT 5;

-- CreateTable
CREATE TABLE `User` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `role` ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Monitor_userId_url_key` ON `Monitor`(`userId`, `url`);

-- AddForeignKey
ALTER TABLE `Monitor` ADD CONSTRAINT `Monitor_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
