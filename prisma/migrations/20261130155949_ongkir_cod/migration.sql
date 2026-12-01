-- AlterTable
ALTER TABLE `order` ADD COLUMN `shipping_paid` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `tracking_number` VARCHAR(191) NOT NULL DEFAULT '';
