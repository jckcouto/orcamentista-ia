import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean, index } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["admin", "gestor", "vendedor", "user"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Clientes - empresas ou pessoas físicas que contratam serviços
 */
export const clients = mysqlTable("clients", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  document: varchar("document", { length: 20 }), // CPF ou CNPJ
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 20 }),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 2 }),
  zipCode: varchar("zipCode", { length: 10 }),
  notes: text("notes"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  createdByIdx: index("clients_createdBy_idx").on(table.createdBy),
}));

export type Client = typeof clients.$inferSelect;
export type InsertClient = typeof clients.$inferInsert;

/**
 * Projetos/Obras - cada projeto pertence a um cliente
 */
export const projects = mysqlTable("projects", {
  id: int("id").autoincrement().primaryKey(),
  clientId: int("clientId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  location: text("location"), // Endereço da obra
  status: mysqlEnum("status", ["planejamento", "orcamento", "aprovado", "em_execucao", "concluido", "cancelado"]).default("planejamento").notNull(),
  startDate: timestamp("startDate"),
  endDate: timestamp("endDate"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  clientIdIdx: index("projects_clientId_idx").on(table.clientId),
  createdByIdx: index("projects_createdBy_idx").on(table.createdBy),
}));

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

/**
 * Anexos - fotos, documentos e arquivos vinculados a projetos
 */
export const attachments = mysqlTable("attachments", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileKey: varchar("fileKey", { length: 512 }).notNull(), // S3 key
  fileUrl: text("fileUrl").notNull(), // S3 URL
  fileType: varchar("fileType", { length: 100 }), // MIME type
  fileSize: int("fileSize"), // bytes
  description: text("description"),
  uploadedBy: int("uploadedBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  projectIdIdx: index("attachments_projectId_idx").on(table.projectId),
}));

export type Attachment = typeof attachments.$inferSelect;
export type InsertAttachment = typeof attachments.$inferInsert;

/**
 * Categorias - para organizar itens do catálogo
 */
export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  parentId: int("parentId"), // Para categorias hierárquicas
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

/**
 * Fornecedores - empresas que fornecem materiais e serviços
 */
export const suppliers = mysqlTable("suppliers", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  document: varchar("document", { length: 20 }), // CNPJ
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 20 }),
  address: text("address"),
  website: varchar("website", { length: 255 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Supplier = typeof suppliers.$inferSelect;
export type InsertSupplier = typeof suppliers.$inferInsert;

/**
 * Itens do catálogo - materiais e serviços disponíveis para orçamentos
 */
export const catalogItems = mysqlTable("catalogItems", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  categoryId: int("categoryId"),
  unit: varchar("unit", { length: 20 }).notNull(), // m², m³, un, kg, etc.
  basePrice: decimal("basePrice", { precision: 10, scale: 2 }).notNull(),
  laborPercentage: decimal("laborPercentage", { precision: 5, scale: 2 }).default("0"), // % de mão-de-obra
  supplierId: int("supplierId"),
  imageUrl: text("imageUrl"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  categoryIdIdx: index("catalogItems_categoryId_idx").on(table.categoryId),
  supplierIdIdx: index("catalogItems_supplierId_idx").on(table.supplierId),
}));

export type CatalogItem = typeof catalogItems.$inferSelect;
export type InsertCatalogItem = typeof catalogItems.$inferInsert;

/**
 * Orçamentos - documento principal de precificação
 */
export const budgets = mysqlTable("budgets", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  version: int("version").default(1).notNull(), // Versionamento
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  status: mysqlEnum("status", ["rascunho", "em_revisao", "aprovado", "rejeitado", "enviado"]).default("rascunho").notNull(),
  subtotal: decimal("subtotal", { precision: 12, scale: 2 }).default("0").notNull(),
  laborCost: decimal("laborCost", { precision: 12, scale: 2 }).default("0").notNull(),
  marginPercentage: decimal("marginPercentage", { precision: 5, scale: 2 }).default("0").notNull(),
  discount: decimal("discount", { precision: 12, scale: 2 }).default("0").notNull(),
  total: decimal("total", { precision: 12, scale: 2 }).default("0").notNull(),
  validUntil: timestamp("validUntil"),
  notes: text("notes"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  projectIdIdx: index("budgets_projectId_idx").on(table.projectId),
  createdByIdx: index("budgets_createdBy_idx").on(table.createdBy),
}));

export type Budget = typeof budgets.$inferSelect;
export type InsertBudget = typeof budgets.$inferInsert;

/**
 * Itens do orçamento - linhas individuais de cada orçamento
 */
export const budgetItems = mysqlTable("budgetItems", {
  id: int("id").autoincrement().primaryKey(),
  budgetId: int("budgetId").notNull(),
  catalogItemId: int("catalogItemId"),
  customName: varchar("customName", { length: 255 }), // Para itens não catalogados
  description: text("description"),
  quantity: decimal("quantity", { precision: 10, scale: 3 }).notNull(),
  unit: varchar("unit", { length: 20 }).notNull(),
  unitPrice: decimal("unitPrice", { precision: 10, scale: 2 }).notNull(),
  laborPercentage: decimal("laborPercentage", { precision: 5, scale: 2 }).default("0").notNull(),
  subtotal: decimal("subtotal", { precision: 12, scale: 2 }).notNull(),
  displayOrder: int("displayOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  budgetIdIdx: index("budgetItems_budgetId_idx").on(table.budgetId),
}));

export type BudgetItem = typeof budgetItems.$inferSelect;
export type InsertBudgetItem = typeof budgetItems.$inferInsert;

/**
 * Histórico de alterações - audit trail para orçamentos
 */
export const budgetHistory = mysqlTable("budgetHistory", {
  id: int("id").autoincrement().primaryKey(),
  budgetId: int("budgetId").notNull(),
  version: int("version").notNull(),
  changedBy: int("changedBy").notNull(),
  changeType: mysqlEnum("changeType", ["criacao", "edicao", "status", "aprovacao", "rejeicao"]).notNull(),
  changeDescription: text("changeDescription"),
  snapshotData: text("snapshotData"), // JSON snapshot do orçamento
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  budgetIdIdx: index("budgetHistory_budgetId_idx").on(table.budgetId),
}));

export type BudgetHistory = typeof budgetHistory.$inferSelect;
export type InsertBudgetHistory = typeof budgetHistory.$inferInsert;

/**
 * Templates de propostas - modelos reutilizáveis
 */
export const proposalTemplates = mysqlTable("proposalTemplates", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  content: text("content").notNull(), // HTML/Markdown template
  isDefault: boolean("isDefault").default(false).notNull(),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProposalTemplate = typeof proposalTemplates.$inferSelect;
export type InsertProposalTemplate = typeof proposalTemplates.$inferInsert;

/**
 * Propostas - documentos gerados a partir de orçamentos
 */
export const proposals = mysqlTable("proposals", {
  id: int("id").autoincrement().primaryKey(),
  budgetId: int("budgetId").notNull(),
  templateId: int("templateId"),
  proposalNumber: varchar("proposalNumber", { length: 50 }).notNull().unique(),
  status: mysqlEnum("status", ["rascunho", "enviada", "visualizada", "aprovada", "rejeitada", "expirada"]).default("rascunho").notNull(),
  pdfUrl: text("pdfUrl"), // URL do PDF gerado
  pdfKey: varchar("pdfKey", { length: 512 }), // S3 key
  sentAt: timestamp("sentAt"),
  viewedAt: timestamp("viewedAt"),
  respondedAt: timestamp("respondedAt"),
  expiresAt: timestamp("expiresAt"),
  notes: text("notes"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  budgetIdIdx: index("proposals_budgetId_idx").on(table.budgetId),
}));

export type Proposal = typeof proposals.$inferSelect;
export type InsertProposal = typeof proposals.$inferInsert;

/**
 * Configurações da empresa - branding e informações
 */
export const companySettings = mysqlTable("companySettings", {
  id: int("id").autoincrement().primaryKey(),
  companyName: varchar("companyName", { length: 255 }).notNull(),
  document: varchar("document", { length: 20 }), // CNPJ
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 20 }),
  address: text("address"),
  logoUrl: text("logoUrl"),
  logoKey: varchar("logoKey", { length: 512 }),
  primaryColor: varchar("primaryColor", { length: 7 }).default("#0D4F6A"),
  secondaryColor: varchar("secondaryColor", { length: 7 }).default("#19A974"),
  defaultMargin: decimal("defaultMargin", { precision: 5, scale: 2 }).default("20"),
  defaultValidityDays: int("defaultValidityDays").default(30),
  updatedBy: int("updatedBy"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CompanySettings = typeof companySettings.$inferSelect;
export type InsertCompanySettings = typeof companySettings.$inferInsert;

/**
 * API Keys - para acesso à API pública
 */
export const apiKeys = mysqlTable("apiKeys", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  key: varchar("key", { length: 64 }).notNull().unique(),
  isActive: boolean("isActive").default(true).notNull(),
  lastUsedAt: timestamp("lastUsedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt"),
}, (table) => ({
  userIdIdx: index("apiKeys_userId_idx").on(table.userId),
}));

export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = typeof apiKeys.$inferInsert;

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  clients: many(clients),
  projects: many(projects),
  budgets: many(budgets),
  proposals: many(proposals),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [clients.createdBy],
    references: [users.id],
  }),
  projects: many(projects),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  client: one(clients, {
    fields: [projects.clientId],
    references: [clients.id],
  }),
  createdBy: one(users, {
    fields: [projects.createdBy],
    references: [users.id],
  }),
  budgets: many(budgets),
  attachments: many(attachments),
}));

export const attachmentsRelations = relations(attachments, ({ one }) => ({
  project: one(projects, {
    fields: [attachments.projectId],
    references: [projects.id],
  }),
  uploadedBy: one(users, {
    fields: [attachments.uploadedBy],
    references: [users.id],
  }),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
  }),
  children: many(categories),
  items: many(catalogItems),
}));

export const suppliersRelations = relations(suppliers, ({ many }) => ({
  items: many(catalogItems),
}));

export const catalogItemsRelations = relations(catalogItems, ({ one, many }) => ({
  category: one(categories, {
    fields: [catalogItems.categoryId],
    references: [categories.id],
  }),
  supplier: one(suppliers, {
    fields: [catalogItems.supplierId],
    references: [suppliers.id],
  }),
  budgetItems: many(budgetItems),
}));

export const budgetsRelations = relations(budgets, ({ one, many }) => ({
  project: one(projects, {
    fields: [budgets.projectId],
    references: [projects.id],
  }),
  createdBy: one(users, {
    fields: [budgets.createdBy],
    references: [users.id],
  }),
  items: many(budgetItems),
  history: many(budgetHistory),
  proposals: many(proposals),
}));

export const budgetItemsRelations = relations(budgetItems, ({ one }) => ({
  budget: one(budgets, {
    fields: [budgetItems.budgetId],
    references: [budgets.id],
  }),
  catalogItem: one(catalogItems, {
    fields: [budgetItems.catalogItemId],
    references: [catalogItems.id],
  }),
}));

export const budgetHistoryRelations = relations(budgetHistory, ({ one }) => ({
  budget: one(budgets, {
    fields: [budgetHistory.budgetId],
    references: [budgets.id],
  }),
  changedBy: one(users, {
    fields: [budgetHistory.changedBy],
    references: [users.id],
  }),
}));

export const proposalTemplatesRelations = relations(proposalTemplates, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [proposalTemplates.createdBy],
    references: [users.id],
  }),
  proposals: many(proposals),
}));

export const proposalsRelations = relations(proposals, ({ one }) => ({
  budget: one(budgets, {
    fields: [proposals.budgetId],
    references: [budgets.id],
  }),
  template: one(proposalTemplates, {
    fields: [proposals.templateId],
    references: [proposalTemplates.id],
  }),
  createdBy: one(users, {
    fields: [proposals.createdBy],
    references: [users.id],
  }),
}));

export const apiKeysRelations = relations(apiKeys, ({ one }) => ({
  user: one(users, {
    fields: [apiKeys.userId],
    references: [users.id],
  }),
}));
