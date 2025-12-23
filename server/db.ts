import { eq, desc, and, sql, like, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  clients,
  InsertClient,
  projects,
  InsertProject,
  attachments,
  InsertAttachment,
  categories,
  InsertCategory,
  suppliers,
  InsertSupplier,
  catalogItems,
  InsertCatalogItem,
  budgets,
  InsertBudget,
  budgetItems,
  InsertBudgetItem,
  budgetHistory,
  InsertBudgetHistory,
  proposalTemplates,
  InsertProposalTemplate,
  proposals,
  InsertProposal,
  companySettings,
  InsertCompanySettings,
  apiKeys,
  InsertApiKey,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============================================================================
// USER OPERATIONS
// ============================================================================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============================================================================
// CLIENT OPERATIONS
// ============================================================================

export async function createClient(client: InsertClient) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(clients).values(client);
  return result;
}

export async function getClientById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(clients).where(eq(clients.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function listClients(userId: number, search?: string) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [eq(clients.createdBy, userId)];

  if (search) {
    conditions.push(
      or(
        like(clients.name, `%${search}%`),
        like(clients.email, `%${search}%`),
        like(clients.document, `%${search}%`)
      )!
    );
  }

  return await db.select().from(clients).where(and(...conditions)).orderBy(desc(clients.createdAt));
}

export async function updateClient(id: number, data: Partial<InsertClient>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(clients).set(data).where(eq(clients.id, id));
}

export async function deleteClient(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(clients).where(eq(clients.id, id));
}

// ============================================================================
// PROJECT OPERATIONS
// ============================================================================

export async function createProject(project: InsertProject) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(projects).values(project);
  return result;
}

export async function getProjectById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function listProjects(userId: number, clientId?: number) {
  const db = await getDb();
  if (!db) return [];

  if (clientId) {
    return await db
      .select()
      .from(projects)
      .where(and(eq(projects.createdBy, userId), eq(projects.clientId, clientId)))
      .orderBy(desc(projects.createdAt));
  }

  return await db.select().from(projects).where(eq(projects.createdBy, userId)).orderBy(desc(projects.createdAt));
}

export async function updateProject(id: number, data: Partial<InsertProject>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(projects).set(data).where(eq(projects.id, id));
}

export async function deleteProject(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(projects).where(eq(projects.id, id));
}

// ============================================================================
// ATTACHMENT OPERATIONS
// ============================================================================

export async function createAttachment(attachment: InsertAttachment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(attachments).values(attachment);
}

export async function listAttachments(projectId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(attachments)
    .where(eq(attachments.projectId, projectId))
    .orderBy(desc(attachments.createdAt));
}

export async function deleteAttachment(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(attachments).where(eq(attachments.id, id));
}

// ============================================================================
// CATEGORY OPERATIONS
// ============================================================================

export async function createCategory(category: InsertCategory) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(categories).values(category);
}

export async function listCategories() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(categories).orderBy(categories.name);
}

export async function updateCategory(id: number, data: Partial<InsertCategory>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(categories).set(data).where(eq(categories.id, id));
}

export async function deleteCategory(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(categories).where(eq(categories.id, id));
}

// ============================================================================
// SUPPLIER OPERATIONS
// ============================================================================

export async function createSupplier(supplier: InsertSupplier) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(suppliers).values(supplier);
}

export async function listSuppliers() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(suppliers).orderBy(suppliers.name);
}

export async function updateSupplier(id: number, data: Partial<InsertSupplier>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(suppliers).set(data).where(eq(suppliers.id, id));
}

export async function deleteSupplier(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(suppliers).where(eq(suppliers.id, id));
}

// ============================================================================
// CATALOG ITEM OPERATIONS
// ============================================================================

export async function createCatalogItem(item: InsertCatalogItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(catalogItems).values(item);
}

export async function getCatalogItemById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(catalogItems).where(eq(catalogItems.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function listCatalogItems(search?: string, categoryId?: number) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [eq(catalogItems.isActive, true)];

  if (search) {
    conditions.push(
      or(
        like(catalogItems.name, `%${search}%`),
        like(catalogItems.code, `%${search}%`),
        like(catalogItems.description, `%${search}%`)
      )!
    );
  }

  if (categoryId) {
    conditions.push(eq(catalogItems.categoryId, categoryId));
  }

  return await db.select().from(catalogItems).where(and(...conditions)).orderBy(catalogItems.name);
}

export async function updateCatalogItem(id: number, data: Partial<InsertCatalogItem>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(catalogItems).set(data).where(eq(catalogItems.id, id));
}

export async function deleteCatalogItem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(catalogItems).set({ isActive: false }).where(eq(catalogItems.id, id));
}

// ============================================================================
// BUDGET OPERATIONS
// ============================================================================

export async function createBudget(budget: InsertBudget) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(budgets).values(budget);
  return result;
}

export async function getBudgetById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(budgets).where(eq(budgets.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function listBudgets(userId: number, projectId?: number) {
  const db = await getDb();
  if (!db) return [];

  if (projectId) {
    return await db
      .select()
      .from(budgets)
      .where(and(eq(budgets.createdBy, userId), eq(budgets.projectId, projectId)))
      .orderBy(desc(budgets.createdAt));
  }

  return await db.select().from(budgets).where(eq(budgets.createdBy, userId)).orderBy(desc(budgets.createdAt));
}

export async function updateBudget(id: number, data: Partial<InsertBudget>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(budgets).set(data).where(eq(budgets.id, id));
}

export async function deleteBudget(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(budgets).where(eq(budgets.id, id));
}

// ============================================================================
// BUDGET ITEM OPERATIONS
// ============================================================================

export async function createBudgetItem(item: InsertBudgetItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(budgetItems).values(item);
}

export async function listBudgetItems(budgetId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(budgetItems)
    .where(eq(budgetItems.budgetId, budgetId))
    .orderBy(budgetItems.displayOrder);
}

export async function updateBudgetItem(id: number, data: Partial<InsertBudgetItem>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(budgetItems).set(data).where(eq(budgetItems.id, id));
}

export async function deleteBudgetItem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(budgetItems).where(eq(budgetItems.id, id));
}

// ============================================================================
// BUDGET HISTORY OPERATIONS
// ============================================================================

export async function createBudgetHistory(history: InsertBudgetHistory) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(budgetHistory).values(history);
}

export async function listBudgetHistory(budgetId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(budgetHistory)
    .where(eq(budgetHistory.budgetId, budgetId))
    .orderBy(desc(budgetHistory.createdAt));
}

// ============================================================================
// PROPOSAL TEMPLATE OPERATIONS
// ============================================================================

export async function createProposalTemplate(template: InsertProposalTemplate) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(proposalTemplates).values(template);
}

export async function listProposalTemplates() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(proposalTemplates).orderBy(desc(proposalTemplates.isDefault), proposalTemplates.name);
}

export async function getProposalTemplateById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(proposalTemplates).where(eq(proposalTemplates.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateProposalTemplate(id: number, data: Partial<InsertProposalTemplate>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(proposalTemplates).set(data).where(eq(proposalTemplates.id, id));
}

export async function deleteProposalTemplate(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(proposalTemplates).where(eq(proposalTemplates.id, id));
}

// ============================================================================
// PROPOSAL OPERATIONS
// ============================================================================

export async function createProposal(proposal: InsertProposal) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(proposals).values(proposal);
}

export async function getProposalById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(proposals).where(eq(proposals.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function listProposals(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(proposals).where(eq(proposals.createdBy, userId)).orderBy(desc(proposals.createdAt));
}

export async function updateProposal(id: number, data: Partial<InsertProposal>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(proposals).set(data).where(eq(proposals.id, id));
}

export async function deleteProposal(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(proposals).where(eq(proposals.id, id));
}

// ============================================================================
// COMPANY SETTINGS OPERATIONS
// ============================================================================

export async function getCompanySettings() {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(companySettings).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function upsertCompanySettings(settings: InsertCompanySettings) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await getCompanySettings();

  if (existing) {
    return await db.update(companySettings).set(settings).where(eq(companySettings.id, existing.id));
  } else {
    return await db.insert(companySettings).values(settings);
  }
}

// ============================================================================
// API KEY OPERATIONS
// ============================================================================

export async function createApiKey(apiKey: InsertApiKey) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(apiKeys).values(apiKey);
}

export async function listApiKeys(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(apiKeys).where(eq(apiKeys.userId, userId)).orderBy(desc(apiKeys.createdAt));
}

export async function getApiKeyByKey(key: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(apiKeys).where(and(eq(apiKeys.key, key), eq(apiKeys.isActive, true))).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateApiKeyLastUsed(id: number) {
  const db = await getDb();
  if (!db) return;

  return await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, id));
}

export async function deleteApiKey(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(apiKeys).set({ isActive: false }).where(eq(apiKeys.id, id));
}

// ============================================================================
// DASHBOARD / ANALYTICS OPERATIONS
// ============================================================================

export async function getDashboardStats(userId: number) {
  const db = await getDb();
  if (!db) return null;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Total de propostas em aberto
  const openProposalsResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(proposals)
    .where(and(eq(proposals.createdBy, userId), eq(proposals.status, "enviada")));

  const openProposals = openProposalsResult[0]?.count || 0;

  // Faturamento MTD (propostas aprovadas no mês atual)
  const monthlyRevenueResult = await db
    .select({ total: sql<number>`sum(${budgets.total})` })
    .from(proposals)
    .innerJoin(budgets, eq(proposals.budgetId, budgets.id))
    .where(
      and(
        eq(proposals.createdBy, userId),
        eq(proposals.status, "aprovada"),
        sql`${proposals.respondedAt} >= ${startOfMonth}`
      )
    );

  const monthlyRevenue = monthlyRevenueResult[0]?.total || 0;

  // Ticket médio (média do total de orçamentos aprovados)
  const avgTicketResult = await db
    .select({ avg: sql<number>`avg(${budgets.total})` })
    .from(proposals)
    .innerJoin(budgets, eq(proposals.budgetId, budgets.id))
    .where(and(eq(proposals.createdBy, userId), eq(proposals.status, "aprovada")));

  const avgTicket = avgTicketResult[0]?.avg || 0;

  // Pipeline de vendas (contagem por status)
  const pipelineResult = await db
    .select({
      status: proposals.status,
      count: sql<number>`count(*)`,
    })
    .from(proposals)
    .where(eq(proposals.createdBy, userId))
    .groupBy(proposals.status);

  const pipeline = pipelineResult.reduce(
    (acc, row) => {
      acc[row.status] = row.count;
      return acc;
    },
    {} as Record<string, number>
  );

  return {
    openProposals,
    monthlyRevenue,
    avgTicket,
    pipeline,
  };
}
