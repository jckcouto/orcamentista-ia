CREATE TABLE `apiKeys` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`key` varchar(64) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`lastUsedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp,
	CONSTRAINT `apiKeys_id` PRIMARY KEY(`id`),
	CONSTRAINT `apiKeys_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`fileName` varchar(255) NOT NULL,
	`fileKey` varchar(512) NOT NULL,
	`fileUrl` text NOT NULL,
	`fileType` varchar(100),
	`fileSize` int,
	`description` text,
	`uploadedBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attachments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `budgetHistory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`budgetId` int NOT NULL,
	`version` int NOT NULL,
	`changedBy` int NOT NULL,
	`changeType` enum('criacao','edicao','status','aprovacao','rejeicao') NOT NULL,
	`changeDescription` text,
	`snapshotData` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `budgetHistory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `budgetItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`budgetId` int NOT NULL,
	`catalogItemId` int,
	`customName` varchar(255),
	`description` text,
	`quantity` decimal(10,3) NOT NULL,
	`unit` varchar(20) NOT NULL,
	`unitPrice` decimal(10,2) NOT NULL,
	`laborPercentage` decimal(5,2) NOT NULL DEFAULT '0',
	`subtotal` decimal(12,2) NOT NULL,
	`displayOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `budgetItems_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `budgets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`version` int NOT NULL DEFAULT 1,
	`name` varchar(255) NOT NULL,
	`description` text,
	`status` enum('rascunho','em_revisao','aprovado','rejeitado','enviado') NOT NULL DEFAULT 'rascunho',
	`subtotal` decimal(12,2) NOT NULL DEFAULT '0',
	`laborCost` decimal(12,2) NOT NULL DEFAULT '0',
	`marginPercentage` decimal(5,2) NOT NULL DEFAULT '0',
	`discount` decimal(12,2) NOT NULL DEFAULT '0',
	`total` decimal(12,2) NOT NULL DEFAULT '0',
	`validUntil` timestamp,
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `budgets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `catalogItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(50) NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`categoryId` int,
	`unit` varchar(20) NOT NULL,
	`basePrice` decimal(10,2) NOT NULL,
	`laborPercentage` decimal(5,2) DEFAULT '0',
	`supplierId` int,
	`imageUrl` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `catalogItems_id` PRIMARY KEY(`id`),
	CONSTRAINT `catalogItems_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`parentId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `categories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `clients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`document` varchar(20),
	`email` varchar(320),
	`phone` varchar(20),
	`address` text,
	`city` varchar(100),
	`state` varchar(2),
	`zipCode` varchar(10),
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clients_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `companySettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`companyName` varchar(255) NOT NULL,
	`document` varchar(20),
	`email` varchar(320),
	`phone` varchar(20),
	`address` text,
	`logoUrl` text,
	`logoKey` varchar(512),
	`primaryColor` varchar(7) DEFAULT '#0D4F6A',
	`secondaryColor` varchar(7) DEFAULT '#19A974',
	`defaultMargin` decimal(5,2) DEFAULT '20',
	`defaultValidityDays` int DEFAULT 30,
	`updatedBy` int,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `companySettings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clientId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`location` text,
	`status` enum('planejamento','orcamento','aprovado','em_execucao','concluido','cancelado') NOT NULL DEFAULT 'planejamento',
	`startDate` timestamp,
	`endDate` timestamp,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `projects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `proposalTemplates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`content` text NOT NULL,
	`isDefault` boolean NOT NULL DEFAULT false,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `proposalTemplates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `proposals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`budgetId` int NOT NULL,
	`templateId` int,
	`proposalNumber` varchar(50) NOT NULL,
	`status` enum('rascunho','enviada','visualizada','aprovada','rejeitada','expirada') NOT NULL DEFAULT 'rascunho',
	`pdfUrl` text,
	`pdfKey` varchar(512),
	`sentAt` timestamp,
	`viewedAt` timestamp,
	`respondedAt` timestamp,
	`expiresAt` timestamp,
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `proposals_id` PRIMARY KEY(`id`),
	CONSTRAINT `proposals_proposalNumber_unique` UNIQUE(`proposalNumber`)
);
--> statement-breakpoint
CREATE TABLE `suppliers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`document` varchar(20),
	`email` varchar(320),
	`phone` varchar(20),
	`address` text,
	`website` varchar(255),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `suppliers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('admin','gestor','vendedor','user') NOT NULL DEFAULT 'user';--> statement-breakpoint
CREATE INDEX `apiKeys_userId_idx` ON `apiKeys` (`userId`);--> statement-breakpoint
CREATE INDEX `attachments_projectId_idx` ON `attachments` (`projectId`);--> statement-breakpoint
CREATE INDEX `budgetHistory_budgetId_idx` ON `budgetHistory` (`budgetId`);--> statement-breakpoint
CREATE INDEX `budgetItems_budgetId_idx` ON `budgetItems` (`budgetId`);--> statement-breakpoint
CREATE INDEX `budgets_projectId_idx` ON `budgets` (`projectId`);--> statement-breakpoint
CREATE INDEX `budgets_createdBy_idx` ON `budgets` (`createdBy`);--> statement-breakpoint
CREATE INDEX `catalogItems_categoryId_idx` ON `catalogItems` (`categoryId`);--> statement-breakpoint
CREATE INDEX `catalogItems_supplierId_idx` ON `catalogItems` (`supplierId`);--> statement-breakpoint
CREATE INDEX `clients_createdBy_idx` ON `clients` (`createdBy`);--> statement-breakpoint
CREATE INDEX `projects_clientId_idx` ON `projects` (`clientId`);--> statement-breakpoint
CREATE INDEX `projects_createdBy_idx` ON `projects` (`createdBy`);--> statement-breakpoint
CREATE INDEX `proposals_budgetId_idx` ON `proposals` (`budgetId`);