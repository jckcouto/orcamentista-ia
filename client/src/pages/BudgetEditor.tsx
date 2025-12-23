import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Plus, Trash2, Loader2, Save, Calculator } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

export default function BudgetEditor() {
  const [, params] = useRoute("/budgets/:id/edit");
  const [, setLocation] = useLocation();
  const budgetId = params?.id ? parseInt(params.id) : null;

  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = useState(false);
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<any>(null);
  const [quantity, setQuantity] = useState("1");
  const [searchCatalog, setSearchCatalog] = useState("");

  const utils = trpc.useUtils();
  const { data: budget, isLoading } = trpc.budgets.get.useQuery(
    { id: budgetId! },
    { enabled: !!budgetId }
  );
  const { data: budgetItems } = trpc.budgetItems.list.useQuery(
    { budgetId: budgetId! },
    { enabled: !!budgetId }
  );
  const { data: catalogItems } = trpc.catalog.list.useQuery({ search: searchCatalog });

  const addItemMutation = trpc.budgetItems.create.useMutation({
    onSuccess: () => {
      utils.budgetItems.list.invalidate();
      utils.budgets.get.invalidate();
      toast.success("Item adicionado!");
      setIsAddItemDialogOpen(false);
      setSelectedCatalogItem(null);
      setQuantity("1");
    },
  });

  const updateItemMutation = trpc.budgetItems.update.useMutation({
    onSuccess: () => {
      utils.budgetItems.list.invalidate();
      utils.budgets.get.invalidate();
      toast.success("Item atualizado!");
    },
  });

  const deleteItemMutation = trpc.budgetItems.delete.useMutation({
    onSuccess: () => {
      utils.budgetItems.list.invalidate();
      utils.budgets.get.invalidate();
      toast.success("Item removido!");
    },
  });

  const recalculateMutation = trpc.budgets.recalculate.useMutation({
    onSuccess: () => {
      utils.budgets.get.invalidate();
      toast.success("Totais recalculados!");
    },
  });

  const handleAddItem = async () => {
    if (!selectedCatalogItem || !budgetId) return;

    try {
      await addItemMutation.mutateAsync({
        budgetId,
        catalogItemId: selectedCatalogItem.id,
        quantity: parseFloat(quantity).toString(),
        unit: selectedCatalogItem.unit,
        unitPrice: selectedCatalogItem.basePrice,
      });
    } catch (error) {
      toast.error("Erro ao adicionar item");
    }
  };

  const handleUpdateItem = async (itemId: number, field: string, value: string) => {
    try {
      await updateItemMutation.mutateAsync({
        id: itemId,
        data: { [field]: value },
      });
    } catch (error) {
      toast.error("Erro ao atualizar item");
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    if (!confirm("Remover este item do orçamento?")) return;
    try {
      await deleteItemMutation.mutateAsync({ id: itemId });
    } catch (error) {
      toast.error("Erro ao remover item");
    }
  };

  const handleRecalculate = async () => {
    if (!budgetId) return;
    try {
      await recalculateMutation.mutateAsync({ id: budgetId });
    } catch (error) {
      toast.error("Erro ao recalcular");
    }
  };

  const formatCurrency = (value: string | number) => {
    const numValue = typeof value === "string" ? parseFloat(value) : value;
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(numValue);
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!budget) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Orçamento não encontrado</p>
          <Button onClick={() => setLocation("/budgets")} variant="outline" className="mt-4">
            Voltar
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => setLocation("/budgets")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{budget.name}</h1>
              <p className="text-muted-foreground mt-1">
                Versão {budget.version} • {budget.description || "Sem descrição"}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleRecalculate} variant="outline" disabled={recalculateMutation.isPending}>
              {recalculateMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Calculator className="w-4 h-4 mr-2" />
              )}
              Recalcular
            </Button>
            <Button onClick={() => setIsAddItemDialogOpen(true)} size="lg">
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Item
            </Button>
          </div>
        </div>

        {/* Totais */}
        <div className="grid grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Subtotal</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(budget.subtotal)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Mão de Obra</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(budget.laborCost)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Desconto</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(budget.discount)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-primary">Total Geral</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{formatCurrency(budget.total)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Tabela de Itens */}
        <Card>
          <CardHeader>
            <CardTitle>Itens do Orçamento</CardTitle>
            <CardDescription>{budgetItems?.length || 0} item(ns) no orçamento</CardDescription>
          </CardHeader>
          <CardContent>
            {budgetItems && budgetItems.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Unidade</TableHead>
                    <TableHead>Quantidade</TableHead>
                    <TableHead>Preço Unit.</TableHead>
                    <TableHead>Subtotal</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {budgetItems.map((item: any) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="font-medium">{item.description || `Item ${item.id}`}</div>
                      </TableCell>
                      <TableCell>{item.unit || "-"}</TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.01"
                          defaultValue={item.quantity}
                          onBlur={(e) => handleUpdateItem(item.id, "quantity", e.target.value)}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          defaultValue={item.unitPrice}
                          onBlur={(e) => handleUpdateItem(item.id, "unitPrice", e.target.value)}
                          className="w-32"
                        />
                      </TableCell>
                      <TableCell className="font-medium">{formatCurrency(item.subtotal)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteItem(item.id)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Nenhum item adicionado</p>
                <Button onClick={() => setIsAddItemDialogOpen(true)} variant="outline" className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar Primeiro Item
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Dialog Adicionar Item */}
        <Dialog open={isAddItemDialogOpen} onOpenChange={setIsAddItemDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Adicionar Item do Catálogo</DialogTitle>
              <DialogDescription>Selecione um item e defina a quantidade</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Buscar no Catálogo</Label>
                <Input
                  placeholder="Digite para buscar..."
                  value={searchCatalog}
                  onChange={(e) => setSearchCatalog(e.target.value)}
                />
              </div>
              <div className="border rounded-lg max-h-96 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      <TableHead>Item</TableHead>
                      <TableHead>Unidade</TableHead>
                      <TableHead>Preço</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {catalogItems?.map((item) => (
                      <TableRow
                        key={item.id}
                        className={selectedCatalogItem?.id === item.id ? "bg-accent" : ""}
                      >
                        <TableCell className="font-mono text-sm">{item.code}</TableCell>
                        <TableCell>{item.name}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell>{formatCurrency(item.basePrice)}</TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant={selectedCatalogItem?.id === item.id ? "default" : "outline"}
                            onClick={() => setSelectedCatalogItem(item)}
                          >
                            {selectedCatalogItem?.id === item.id ? "Selecionado" : "Selecionar"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {selectedCatalogItem && (
                <div className="p-4 border rounded-lg bg-accent/50">
                  <Label>Quantidade</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="mt-2"
                  />
                  <div className="mt-4 text-sm">
                    <div className="font-medium">{selectedCatalogItem.name}</div>
                    <div className="text-muted-foreground">
                      {quantity} {selectedCatalogItem.unit} × {formatCurrency(selectedCatalogItem.basePrice)} ={" "}
                      {formatCurrency(parseFloat(quantity) * parseFloat(selectedCatalogItem.basePrice))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddItemDialogOpen(false)}>
                Cancelar
              </Button>
              <Button
                onClick={handleAddItem}
                disabled={!selectedCatalogItem || addItemMutation.isPending}
              >
                {addItemMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Adicionar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
