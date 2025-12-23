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
import { Plus, Search, Pencil, Trash2, Loader2, Upload, Download, Package } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

type CatalogItemForm = {
  code: string;
  name: string;
  description?: string;
  unit: string;
  basePrice: string;
  laborPercentage?: string;
  categoryId?: number;
  supplierId?: number;
};

export default function Catalog() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");

  const utils = trpc.useUtils();
  const { data: items, isLoading } = trpc.catalog.list.useQuery({ search });
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: suppliers } = trpc.suppliers.list.useQuery();
  
  const createMutation = trpc.catalog.create.useMutation({
    onSuccess: () => {
      utils.catalog.list.invalidate();
      toast.success("Item criado com sucesso!");
    },
  });
  
  const updateMutation = trpc.catalog.update.useMutation({
    onSuccess: () => {
      utils.catalog.list.invalidate();
      toast.success("Item atualizado com sucesso!");
    },
  });
  
  const deleteMutation = trpc.catalog.delete.useMutation({
    onSuccess: () => {
      utils.catalog.list.invalidate();
      toast.success("Item excluído com sucesso!");
    },
  });

  const [exportEnabled, setExportEnabled] = useState(false);
  const { data: exportData } = trpc.catalog.exportCsv.useQuery(undefined, {
    enabled: exportEnabled,
  });

  if (exportData && exportEnabled) {
    const blob = new Blob([exportData.csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "catalogo.csv";
    a.click();
    toast.success("Catálogo exportado com sucesso!");
    setExportEnabled(false);
  }

  const { register, handleSubmit, reset, setValue, watch } = useForm<CatalogItemForm>();

  const filteredItems = items?.filter((item) => {
    if (filterCategory !== "all" && item.categoryId?.toString() !== filterCategory) return false;
    return true;
  });

  const onSubmit = async (data: CatalogItemForm) => {
    try {
      const payload: any = {
        ...data,
        categoryId: data.categoryId ? Number(data.categoryId) : undefined,
        supplierId: data.supplierId ? Number(data.supplierId) : undefined,
      };

      if (editingItem) {
        await updateMutation.mutateAsync({ id: editingItem, data: payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      
      setIsDialogOpen(false);
      reset();
      setEditingItem(null);
    } catch (error) {
      toast.error("Erro ao salvar item");
    }
  };

  const handleEdit = (item: any) => {
    setEditingItem(item.id);
    setValue("code", item.code);
    setValue("name", item.name);
    setValue("description", item.description || "");
    setValue("unit", item.unit);
    setValue("basePrice", item.basePrice);
    setValue("laborPercentage", item.laborPercentage || "");
    setValue("categoryId", item.categoryId || undefined);
    setValue("supplierId", item.supplierId || undefined);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir este item?")) return;
    try {
      await deleteMutation.mutateAsync({ id });
    } catch (error) {
      toast.error("Erro ao excluir item");
    }
  };

  const handleNewItem = () => {
    reset();
    setEditingItem(null);
    setIsDialogOpen(true);
  };

  const handleExport = () => {
    setExportEnabled(true);
  };

  const handleImport = () => {
    toast.info("Funcionalidade de importação em desenvolvimento");
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Catálogo de Itens</h1>
            <p className="text-muted-foreground mt-1">Gerencie itens e serviços</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleImport} variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Importar CSV
            </Button>
            <Button onClick={handleExport} variant="outline" disabled={exportEnabled}>
              {exportEnabled ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              Exportar CSV
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={handleNewItem} size="lg">
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Item
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingItem ? "Editar Item" : "Novo Item"}</DialogTitle>
                  <DialogDescription>Preencha os dados do item</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Código *</Label>
                      <Input {...register("code", { required: true })} placeholder="Ex: ITEM-001" />
                    </div>
                    <div>
                      <Label>Unidade *</Label>
                      <Input {...register("unit", { required: true })} placeholder="Ex: m², kg, un" />
                    </div>
                    <div className="col-span-2">
                      <Label>Nome *</Label>
                      <Input {...register("name", { required: true })} placeholder="Nome do item" />
                    </div>
                    <div className="col-span-2">
                      <Label>Descrição</Label>
                      <Textarea {...register("description")} placeholder="Detalhes do item" rows={3} />
                    </div>
                    <div>
                      <Label>Preço Base *</Label>
                      <Input
                        {...register("basePrice", { required: true })}
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <Label>Categoria</Label>
                      <Select
                        value={watch("categoryId")?.toString() || "none"}
                        onValueChange={(value) => setValue("categoryId", value === "none" ? undefined : parseInt(value))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sem categoria</SelectItem>
                          {categories?.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id.toString()}>
                              {cat.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Fornecedor</Label>
                      <Select
                        value={watch("supplierId")?.toString() || "none"}
                        onValueChange={(value) => setValue("supplierId", value === "none" ? undefined : parseInt(value))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sem fornecedor</SelectItem>
                          {suppliers?.map((sup) => (
                            <SelectItem key={sup.id} value={sup.id.toString()}>
                              {sup.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                      {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Salvar
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Busca e Filtros */}
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                Buscar Itens
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                placeholder="Digite para buscar..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Filtrar por Categoria</CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as categorias</SelectItem>
                  {categories?.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
        </div>

        {/* Tabela */}
        <Card>
          <CardHeader>
            <CardTitle>Lista de Itens</CardTitle>
            <CardDescription>{filteredItems?.length || 0} item(ns) encontrado(s)</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : filteredItems && filteredItems.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Unidade</TableHead>
                    <TableHead>Preço</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((item) => {
                    const category = categories?.find((c) => c.id === item.categoryId);
                    
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Package className="w-4 h-4 text-muted-foreground" />
                            <span className="font-mono text-sm">{item.code}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{item.name}</div>
                          {item.description && (
                            <div className="text-sm text-muted-foreground line-clamp-1">
                              {item.description}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {category ? (
                            <Badge variant="outline">{category.name}</Badge>
                          ) : (
                            <span className="text-muted-foreground text-sm">-</span>
                          )}
                        </TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell className="font-medium">{formatCurrency(parseFloat(item.basePrice))}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(item)}>
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)}>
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
                <p className="text-muted-foreground">Nenhum item encontrado</p>
                <Button onClick={handleNewItem} variant="outline" className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Cadastrar Primeiro Item
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
