import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { Plus, Pencil, Trash2, Loader2, FileText, Calendar } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useLocation } from "wouter";

type BudgetForm = {
  projectId: number;
  name: string;
  description?: string;
  validUntil?: string;
};

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  rascunho: { label: "Rascunho", variant: "outline" },
  enviado: { label: "Enviado", variant: "secondary" },
  aprovado: { label: "Aprovado", variant: "default" },
  recusado: { label: "Recusado", variant: "destructive" },
};

export default function Budgets() {
  const [, setLocation] = useLocation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<number | null>(null);

  const utils = trpc.useUtils();
  const { data: budgets, isLoading } = trpc.budgets.list.useQuery({});
  const { data: projects } = trpc.projects.list.useQuery({});
  
  const createMutation = trpc.budgets.create.useMutation({
    onSuccess: (data: any) => {
      utils.budgets.list.invalidate();
      toast.success("Orçamento criado com sucesso!");
      if (data?.id) {
        setLocation(`/budgets/${data.id}/edit`);
      }
    },
  });
  
  const updateMutation = trpc.budgets.update.useMutation({
    onSuccess: () => {
      utils.budgets.list.invalidate();
      toast.success("Orçamento atualizado com sucesso!");
    },
  });
  
  const deleteMutation = trpc.budgets.delete.useMutation({
    onSuccess: () => {
      utils.budgets.list.invalidate();
      toast.success("Orçamento excluído com sucesso!");
    },
  });

  const { register, handleSubmit, reset, setValue, watch } = useForm<BudgetForm>();

  const onSubmit = async (data: BudgetForm) => {
    try {
      const payload: any = {
        ...data,
        projectId: Number(data.projectId),
        validUntil: data.validUntil ? new Date(data.validUntil) : undefined,
      };

      if (editingBudget) {
        await updateMutation.mutateAsync({ id: editingBudget, data: payload });
        setIsDialogOpen(false);
        reset();
        setEditingBudget(null);
      } else {
        await createMutation.mutateAsync(payload);
        setIsDialogOpen(false);
        reset();
        setEditingBudget(null);
      }
    } catch (error) {
      toast.error("Erro ao salvar orçamento");
    }
  };

  const handleEdit = (budget: any) => {
    setEditingBudget(budget.id);
    setValue("projectId", budget.projectId);
    setValue("name", budget.name);
    setValue("description", budget.description || "");
    setValue("validUntil", budget.validUntil ? new Date(budget.validUntil).toISOString().split("T")[0] : "");
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir este orçamento?")) return;
    try {
      await deleteMutation.mutateAsync({ id });
    } catch (error) {
      toast.error("Erro ao excluir orçamento");
    }
  };

  const handleNewBudget = () => {
    reset();
    setEditingBudget(null);
    setIsDialogOpen(true);
  };

  const formatCurrency = (value: string) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(parseFloat(value));
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Orçamentos</h1>
            <p className="text-muted-foreground mt-1">Gerencie seus orçamentos</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleNewBudget} size="lg">
                <Plus className="w-4 h-4 mr-2" />
                Novo Orçamento
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editingBudget ? "Editar Orçamento" : "Novo Orçamento"}</DialogTitle>
                <DialogDescription>Preencha os dados do orçamento</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <Label>Projeto *</Label>
                    <Select
                      value={watch("projectId")?.toString() || ""}
                      onValueChange={(value) => setValue("projectId", parseInt(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um projeto" />
                      </SelectTrigger>
                      <SelectContent>
                        {projects?.map((project) => (
                          <SelectItem key={project.id} value={project.id.toString()}>
                            {project.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label>Nome do Orçamento *</Label>
                    <Input {...register("name", { required: true })} placeholder="Ex: Orçamento Fase 1" />
                  </div>
                  <div className="col-span-2">
                    <Label>Descrição</Label>
                    <Textarea {...register("description")} placeholder="Detalhes do orçamento" rows={3} />
                  </div>
                  <div className="col-span-2">
                    <Label>Válido até</Label>
                    <Input {...register("validUntil")} type="date" />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                    {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    {editingBudget ? "Salvar" : "Criar e Editar"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Lista de Orçamentos</CardTitle>
            <CardDescription>{budgets?.length || 0} orçamento(s) encontrado(s)</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : budgets && budgets.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Orçamento</TableHead>
                    <TableHead>Projeto</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Validade</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {budgets.map((budget) => {
                    const project = projects?.find((p) => p.id === budget.projectId);
                    const status = statusConfig[budget.status] || statusConfig.rascunho;
                    
                    return (
                      <TableRow key={budget.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-muted-foreground" />
                            <div>
                              <div className="font-medium">{budget.name}</div>
                              <div className="text-sm text-muted-foreground">v{budget.version}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{project?.name || "-"}</TableCell>
                        <TableCell>
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </TableCell>
                        <TableCell className="font-medium">{formatCurrency(budget.subtotal)}</TableCell>
                        <TableCell>
                          {budget.validUntil && (
                            <div className="flex items-center gap-2 text-sm">
                              <Calendar className="w-3 h-3" />
                              {new Date(budget.validUntil).toLocaleDateString("pt-BR")}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setLocation(`/budgets/${budget.id}/edit`)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(budget.id)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Nenhum orçamento encontrado</p>
                <Button onClick={handleNewBudget} variant="outline" className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeiro Orçamento
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
