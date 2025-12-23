import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const clientSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  document: z.string().optional(),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().max(2).optional(),
  zipCode: z.string().optional(),
  notes: z.string().optional(),
});

const projectSchema = z.object({
  clientId: z.number().int().positive(),
  name: z.string().min(1, "Nome é obrigatório"),
  description: z.string().optional(),
  location: z.string().optional(),
  status: z.enum(["planejamento", "orcamento", "aprovado", "em_execucao", "concluido", "cancelado"]).optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
});

const categorySchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  description: z.string().optional(),
  parentId: z.number().int().positive().optional(),
});

const supplierSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  document: z.string().optional(),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  website: z.string().url("URL inválida").optional().or(z.literal("")),
  notes: z.string().optional(),
});

const catalogItemSchema = z.object({
  code: z.string().min(1, "Código é obrigatório"),
  name: z.string().min(1, "Nome é obrigatório"),
  description: z.string().optional(),
  categoryId: z.number().int().positive().optional(),
  unit: z.string().min(1, "Unidade é obrigatória"),
  basePrice: z.string().regex(/^\d+(\.\d{1,2})?$/, "Preço inválido"),
  laborPercentage: z.string().regex(/^\d+(\.\d{1,2})?$/, "Percentual inválido").optional(),
  supplierId: z.number().int().positive().optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
});

const budgetSchema = z.object({
  projectId: z.number().int().positive(),
  name: z.string().min(1, "Nome é obrigatório"),
  description: z.string().optional(),
  marginPercentage: z.string().regex(/^\d+(\.\d{1,2})?$/, "Margem inválida").optional(),
  discount: z.string().regex(/^\d+(\.\d{1,2})?$/, "Desconto inválido").optional(),
  validUntil: z.date().optional(),
  notes: z.string().optional(),
});

const budgetItemSchema = z.object({
  budgetId: z.number().int().positive(),
  catalogItemId: z.number().int().positive().optional(),
  customName: z.string().optional(),
  description: z.string().optional(),
  quantity: z.string().regex(/^\d+(\.\d{1,3})?$/, "Quantidade inválida"),
  unit: z.string().min(1, "Unidade é obrigatória"),
  unitPrice: z.string().regex(/^\d+(\.\d{1,2})?$/, "Preço inválido"),
  laborPercentage: z.string().regex(/^\d+(\.\d{1,2})?$/, "Percentual inválido").optional(),
  subtotal: z.string().regex(/^\d+(\.\d{1,2})?$/, "Subtotal inválido").optional(),
  displayOrder: z.number().int().optional(),
});

const proposalTemplateSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  description: z.string().optional(),
  content: z.string().min(1, "Conteúdo é obrigatório"),
  isDefault: z.boolean().optional(),
});

const proposalSchema = z.object({
  budgetId: z.number().int().positive(),
  templateId: z.number().int().positive().optional(),
  expiresAt: z.date().optional(),
  notes: z.string().optional(),
});

const companySettingsSchema = z.object({
  companyName: z.string().min(1, "Nome da empresa é obrigatório"),
  document: z.string().optional(),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Cor inválida").optional(),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Cor inválida").optional(),
  defaultMargin: z.string().regex(/^\d+(\.\d{1,2})?$/, "Margem inválida").optional(),
  defaultValidityDays: z.number().int().positive().optional(),
});

// ============================================================================
// ROUTERS
// ============================================================================

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============================================================================
  // CLIENTS
  // ============================================================================
  clients: router({
    list: protectedProcedure
      .input(
        z.object({
          search: z.string().optional(),
        })
      )
      .query(async ({ ctx, input }) => {
        return await db.listClients(ctx.user.id, input.search);
      }),

    get: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await db.getClientById(input.id);
    }),

    create: protectedProcedure.input(clientSchema).mutation(async ({ ctx, input }) => {
      await db.createClient({
        ...input,
        createdBy: ctx.user.id,
      });
      return { success: true };
    }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          data: clientSchema.partial(),
        })
      )
      .mutation(async ({ input }) => {
        await db.updateClient(input.id, input.data);
        return { success: true };
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteClient(input.id);
      return { success: true };
    }),
  }),

  // ============================================================================
  // PROJECTS
  // ============================================================================
  projects: router({
    list: protectedProcedure
      .input(
        z.object({
          clientId: z.number().optional(),
        })
      )
      .query(async ({ ctx, input }) => {
        return await db.listProjects(ctx.user.id, input.clientId);
      }),

    get: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await db.getProjectById(input.id);
    }),

    create: protectedProcedure.input(projectSchema).mutation(async ({ ctx, input }) => {
      await db.createProject({
        ...input,
        createdBy: ctx.user.id,
      });
      return { success: true };
    }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          data: projectSchema.partial(),
        })
      )
      .mutation(async ({ input }) => {
        await db.updateProject(input.id, input.data);
        return { success: true };
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteProject(input.id);
      return { success: true };
    }),
  }),

  // ============================================================================
  // ATTACHMENTS
  // ============================================================================
  attachments: router({
    list: protectedProcedure.input(z.object({ projectId: z.number() })).query(async ({ input }) => {
      return await db.listAttachments(input.projectId);
    }),

    upload: protectedProcedure
      .input(
        z.object({
          projectId: z.number(),
          fileName: z.string(),
          fileData: z.string(), // base64
          fileType: z.string(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const buffer = Buffer.from(input.fileData, "base64");
        const fileKey = `projects/${input.projectId}/${nanoid()}-${input.fileName}`;

        const { url } = await storagePut(fileKey, buffer, input.fileType);

        await db.createAttachment({
          projectId: input.projectId,
          fileName: input.fileName,
          fileKey,
          fileUrl: url,
          fileType: input.fileType,
          fileSize: buffer.length,
          description: input.description,
          uploadedBy: ctx.user.id,
        });

        return { success: true, url };
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteAttachment(input.id);
      return { success: true };
    }),
  }),

  // ============================================================================
  // CATEGORIES
  // ============================================================================
  categories: router({
    list: protectedProcedure.query(async () => {
      return await db.listCategories();
    }),

    create: protectedProcedure.input(categorySchema).mutation(async ({ input }) => {
      await db.createCategory(input);
      return { success: true };
    }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          data: categorySchema.partial(),
        })
      )
      .mutation(async ({ input }) => {
        await db.updateCategory(input.id, input.data);
        return { success: true };
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteCategory(input.id);
      return { success: true };
    }),
  }),

  // ============================================================================
  // SUPPLIERS
  // ============================================================================
  suppliers: router({
    list: protectedProcedure.query(async () => {
      return await db.listSuppliers();
    }),

    create: protectedProcedure.input(supplierSchema).mutation(async ({ input }) => {
      await db.createSupplier(input);
      return { success: true };
    }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          data: supplierSchema.partial(),
        })
      )
      .mutation(async ({ input }) => {
        await db.updateSupplier(input.id, input.data);
        return { success: true };
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteSupplier(input.id);
      return { success: true };
    }),
  }),

  // ============================================================================
  // CATALOG ITEMS
  // ============================================================================
  catalog: router({
    list: protectedProcedure
      .input(
        z.object({
          search: z.string().optional(),
          categoryId: z.number().optional(),
        })
      )
      .query(async ({ input }) => {
        return await db.listCatalogItems(input.search, input.categoryId);
      }),

    get: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await db.getCatalogItemById(input.id);
    }),

    create: protectedProcedure.input(catalogItemSchema).mutation(async ({ input }) => {
      await db.createCatalogItem(input);
      return { success: true };
    }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          data: catalogItemSchema.partial(),
        })
      )
      .mutation(async ({ input }) => {
        await db.updateCatalogItem(input.id, input.data);
        return { success: true };
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteCatalogItem(input.id);
      return { success: true };
    }),

    // Importação de CSV (placeholder - será implementado com parser)
    importCsv: protectedProcedure
      .input(
        z.object({
          csvData: z.string(),
        })
      )
      .mutation(async () => {
        // TODO: Implementar parser CSV e validação
        return { success: true, imported: 0, errors: [] };
      }),

    // Exportação de CSV
    exportCsv: protectedProcedure.query(async () => {
      const items = await db.listCatalogItems();
      // TODO: Gerar CSV
      return { csv: "" };
    }),
  }),

  // ============================================================================
  // BUDGETS
  // ============================================================================
  budgets: router({
    list: protectedProcedure
      .input(
        z.object({
          projectId: z.number().optional(),
        })
      )
      .query(async ({ ctx, input }) => {
        return await db.listBudgets(ctx.user.id, input.projectId);
      }),

    get: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await db.getBudgetById(input.id);
    }),

    create: protectedProcedure.input(budgetSchema).mutation(async ({ ctx, input }) => {
      await db.createBudget({
        ...input,
        createdBy: ctx.user.id,
        version: 1,
      });

      return { success: true };
    }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          data: budgetSchema.partial(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const budget = await db.getBudgetById(input.id);
        if (!budget) throw new Error("Orçamento não encontrado");

        // Criar entrada no histórico
        await db.createBudgetHistory({
          budgetId: input.id,
          version: budget.version,
          changedBy: ctx.user.id,
          changeType: "edicao",
          changeDescription: "Orçamento atualizado",
          snapshotData: JSON.stringify(budget),
        });

        await db.updateBudget(input.id, input.data);
        return { success: true };
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteBudget(input.id);
      return { success: true };
    }),

    // Histórico de alterações
    history: protectedProcedure.input(z.object({ budgetId: z.number() })).query(async ({ input }) => {
      return await db.listBudgetHistory(input.budgetId);
    }),

    // Recalcular totais
    recalculate: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      const items = await db.listBudgetItems(input.id);
      const budget = await db.getBudgetById(input.id);
      if (!budget) throw new Error("Orçamento não encontrado");

      let subtotal = 0;
      let laborCost = 0;

      items.forEach((item) => {
        const itemSubtotal = parseFloat(item.subtotal);
        const laborPerc = parseFloat(item.laborPercentage);
        subtotal += itemSubtotal;
        laborCost += itemSubtotal * (laborPerc / 100);
      });

      const margin = parseFloat(budget.marginPercentage);
      const discount = parseFloat(budget.discount);
      const total = subtotal + laborCost + subtotal * (margin / 100) - discount;

      await db.updateBudget(input.id, {
        subtotal: subtotal.toFixed(2),
        laborCost: laborCost.toFixed(2),
        total: total.toFixed(2),
      });

      return { success: true, subtotal, laborCost, total };
    }),
  }),

  // ============================================================================
  // BUDGET ITEMS
  // ============================================================================
  budgetItems: router({
    list: protectedProcedure.input(z.object({ budgetId: z.number() })).query(async ({ input }) => {
      return await db.listBudgetItems(input.budgetId);
    }),

    create: protectedProcedure.input(budgetItemSchema).mutation(async ({ input }) => {
      const quantity = parseFloat(input.quantity);
      const unitPrice = parseFloat(input.unitPrice);
      const subtotal = quantity * unitPrice;

      await db.createBudgetItem({
        ...input,
        subtotal: subtotal.toFixed(2),
        laborPercentage: input.laborPercentage || "0",
      });

      return { success: true };
    }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          data: budgetItemSchema.partial(),
        })
      )
      .mutation(async ({ input }) => {
        // Recalcular subtotal se quantidade ou preço mudaram
        let updateData = { ...input.data };
        if (input.data.quantity || input.data.unitPrice) {
          const item = await db.listBudgetItems(input.data.budgetId!);
          const current = item.find((i) => i.id === input.id);
          if (current) {
            const quantity = input.data.quantity ? parseFloat(input.data.quantity) : parseFloat(current.quantity);
            const unitPrice = input.data.unitPrice ? parseFloat(input.data.unitPrice) : parseFloat(current.unitPrice);
            updateData = { ...updateData, subtotal: (quantity * unitPrice).toFixed(2) };
          }
        }

        await db.updateBudgetItem(input.id, updateData);
        return { success: true };
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteBudgetItem(input.id);
      return { success: true };
    }),

    // Reordenar itens
    reorder: protectedProcedure
      .input(
        z.object({
          budgetId: z.number(),
          itemIds: z.array(z.number()),
        })
      )
      .mutation(async ({ input }) => {
        for (let i = 0; i < input.itemIds.length; i++) {
          await db.updateBudgetItem(input.itemIds[i], { displayOrder: i });
        }
        return { success: true };
      }),
  }),

  // ============================================================================
  // PROPOSAL TEMPLATES
  // ============================================================================
  proposalTemplates: router({
    list: protectedProcedure.query(async () => {
      return await db.listProposalTemplates();
    }),

    get: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await db.getProposalTemplateById(input.id);
    }),

    create: protectedProcedure.input(proposalTemplateSchema).mutation(async ({ ctx, input }) => {
      await db.createProposalTemplate({
        ...input,
        createdBy: ctx.user.id,
      });
      return { success: true };
    }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          data: proposalTemplateSchema.partial(),
        })
      )
      .mutation(async ({ input }) => {
        await db.updateProposalTemplate(input.id, input.data);
        return { success: true };
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteProposalTemplate(input.id);
      return { success: true };
    }),
  }),

  // ============================================================================
  // PROPOSALS
  // ============================================================================
  proposals: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await db.listProposals(ctx.user.id);
    }),

    get: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return await db.getProposalById(input.id);
    }),

    create: protectedProcedure.input(proposalSchema).mutation(async ({ ctx, input }) => {
      // Gerar número da proposta
      const proposalNumber = `PROP-${Date.now()}-${nanoid(6)}`;

      await db.createProposal({
        ...input,
        proposalNumber,
        createdBy: ctx.user.id,
      });

      return { success: true, proposalNumber };
    }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          data: proposalSchema.partial(),
        })
      )
      .mutation(async ({ input }) => {
        await db.updateProposal(input.id, input.data);
        return { success: true };
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteProposal(input.id);
      return { success: true };
    }),

    // Gerar PDF (placeholder)
    generatePdf: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      // TODO: Implementar geração de PDF
      const proposal = await db.getProposalById(input.id);
      if (!proposal) throw new Error("Proposta não encontrada");

      return { success: true, pdfUrl: "" };
    }),

    // Enviar por e-mail (placeholder)
    sendEmail: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          email: z.string().email(),
        })
      )
      .mutation(async ({ input }) => {
        // TODO: Implementar envio de e-mail
        await db.updateProposal(input.id, {
          sentAt: new Date(),
          status: "enviada",
        });

        return { success: true };
      }),
  }),

  // ============================================================================
  // COMPANY SETTINGS
  // ============================================================================
  settings: router({
    get: protectedProcedure.query(async () => {
      return await db.getCompanySettings();
    }),

    update: protectedProcedure.input(companySettingsSchema).mutation(async ({ ctx, input }) => {
      await db.upsertCompanySettings({
        ...input,
        updatedBy: ctx.user.id,
      });
      return { success: true };
    }),

    uploadLogo: protectedProcedure
      .input(
        z.object({
          fileName: z.string(),
          fileData: z.string(), // base64
          fileType: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const buffer = Buffer.from(input.fileData, "base64");
        const fileKey = `company/logo-${nanoid()}.${input.fileName.split(".").pop()}`;

        const { url } = await storagePut(fileKey, buffer, input.fileType);

        await db.upsertCompanySettings({
          companyName: "Empresa", // Placeholder
          logoUrl: url,
          logoKey: fileKey,
          updatedBy: ctx.user.id,
        });

        return { success: true, url };
      }),
  }),

  // ============================================================================
  // DASHBOARD
  // ============================================================================
  dashboard: router({
    stats: protectedProcedure.query(async ({ ctx }) => {
      return await db.getDashboardStats(ctx.user.id);
    }),
  }),

  // ============================================================================
  // API KEYS (para API pública)
  // ============================================================================
  apiKeys: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await db.listApiKeys(ctx.user.id);
    }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const key = `sk_${nanoid(32)}`;

        await db.createApiKey({
          userId: ctx.user.id,
          name: input.name,
          key,
        });

        return { success: true, key };
      }),

    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteApiKey(input.id);
      return { success: true };
    }),
  }),
});

export type AppRouter = typeof appRouter;
