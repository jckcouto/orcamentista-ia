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
import { Plus, Pencil, Trash2, Loader2, MapPin, Calendar, Filter } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

type ProjectForm = {
  clientId: number;
  name: string;
  description?: string;
  location?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
};

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  planejamento: { label: "Planejamento", variant: "outline" },
  orcamento: { label: "Orçamento", variant: "secondary" },
  aprovado: { label: "Aprovado", variant: "default" },
  em_execucao: { label: "Em Execução", variant: "default" },
  concluido: { label: "Concluído", variant: "secondary" },
  cancelado: { label: "Cancelado", variant: "destructive" },
};

export default function Projects() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<number | null>(null);
  const [filterClientId, setFilterClientId] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const utils = trpc.useUtils();
  const { data: projects, isLoading } = trpc.projects.list.useQuery({
    clientId: filterClientId !== "all" ? parseInt(filterClientId) : undefined,
  });
  const { data: clients } = trpc.clients.list.useQuery({ search: "" });
  
  const createMutation = trpc.projects.create.useMutation({
    onSuccess: () => {
      utils.projects.list.invalidate();
      toast.success("Projeto criado com sucesso!");
    },
  });
  
  const updateMutation = trpc.projects.update.useMutation({
    onSuccess: () => {
      utils.projects.list.invalidate();
      toast.success("Projeto atualizado com sucesso!");
    },
  });
  
  const deleteMutation = trpc.projects.delete.useMutation({
    onSuccess: () => {
      utils.projects.list.invalidate();
      toast.success("Projeto excluído com sucesso!");
    },
  });

  const { register, handleSubmit, reset, setValue, watch } = useForm<ProjectForm>({
    defaultValues: {
      status: "planejamento",
    },
  });

  const filteredProjects = projects?.filter((project) => {
    if (filterStatus !== "all" && project.status !== filterStatus) return false;
    return true;
  });

  const onSubmit = async (data: ProjectForm) => {
    try {
      const payload: any = {
        ...data,
        clientId: Number(data.clientId),
        startDate: data.startDate ? new Date(data.startDate) : undefined,
        endDate: data.endDate ? new Date(data.endDate) : undefined,
      };

      if (editingProject) {
        await updateMutation.mutateAsync({ id: editingProject, data: payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      
      setIsDialogOpen(false);
      reset();
      setEditingProject(null);
    } catch (error) {
      toast.error("Erro ao salvar projeto");
    }
  };

  const handleEdit = (project: any) => {
    setEditingProject(project.id);
    setValue("clientId", project.clientId);
    setValue("name", project.name);
    setValue("description", project.description || "");
    setValue("location", project.location || "");
    setValue("status", project.status);
    setValue("startDate", project.startDate ? new Date(project.startDate).toISOString().split("T")[0] : "");
    setValue("endDate", project.endDate ? new Date(project.endDate).toISOString().split("T")[0] : "");
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir este projeto?")) return;
    try {
      await deleteMutation.mutateAsync({ id });
    } catch (error) {
      toast.error("Erro ao excluir projeto");
    }
  };

  const handleNewProject = () => {
    reset({ status: "planejamento" });
    setEditingProject(null);
    setIsDialogOpen(true);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Projetos</h1>
            <p className="text-muted-foreground mt-1">Gerencie seus projetos e obras</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleNewProject} size="lg">
                <Plus className="w-4 h-4 mr-2" />
                Novo Projeto
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingProject ? "Editar Projeto" : "Novo Projeto"}</DialogTitle>
                <DialogDescription>Preencha os dados do projeto</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <Label>Cliente *</Label>
                    <Select
                      value={watch("clientId")?.toString() || ""}
                      onValueChange={(value) => setValue("clientId", parseInt(value))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um cliente" />
                      </SelectTrigger>
                      <SelectContent>
                        {clients?.map((client) => (
                          <SelectItem key={client.id} value={client.id.toString()}>
                            {client.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label>Nome do Projeto *</Label>
                    <Input {...register("name", { required: true })} placeholder="Ex: Construção Residencial" />
                  </div>
                  <div className="col-span-2">
                    <Label>Descrição</Label>
                    <Textarea {...register("description")} placeholder="Detalhes do projeto" rows={3} />
                  </div>
                  <div className="col-span-2">
                    <Label>Localização</Label>
                    <Input {...register("location")} placeholder="Endereço da obra" />
                  </div>
                  <div className="col-span-2">
                    <Label>Status</Label>
                    <Select
                      value={watch("status") || "planejamento"}
                      onValueChange={(value) => setValue("status", value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(statusConfig).map(([value, { label }]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Data de Início</Label>
                    <Input {...register("startDate")} type="date" />
                  </div>
                  <div>
                    <Label>Data de Término</Label>
                    <Input {...register("endDate")} type="date" />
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

        {/* Filtros */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filtros
            </CardTitle>
            <CardDescription>Filtre projetos por cliente e status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Cliente</Label>
                <Select value={filterClientId} onValueChange={setFilterClientId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os clientes</SelectItem>
                    {clients?.map((client) => (
                      <SelectItem key={client.id} value={client.id.toString()}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os status</SelectItem>
                    {Object.entries(statusConfig).map(([value, { label }]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabela */}
        <Card>
          <CardHeader>
            <CardTitle>Lista de Projetos</CardTitle>
            <CardDescription>{filteredProjects?.length || 0} projeto(s) encontrado(s)</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : filteredProjects && filteredProjects.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Projeto</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Datas</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProjects.map((project) => {
                    const client = clients?.find((c) => c.id === project.clientId);
                    const status = statusConfig[project.status] || statusConfig.planejamento;
                    
                    return (
                      <TableRow key={project.id}>
                        <TableCell>
                          <div className="font-medium">{project.name}</div>
                          {project.location && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                              <MapPin className="w-3 h-3" />
                              {project.location}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>{client?.name || "-"}</TableCell>
                        <TableCell>
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </TableCell>
                        <TableCell>
                          {project.startDate && (
                            <div className="flex items-center gap-2 text-sm">
                              <Calendar className="w-3 h-3" />
                              {new Date(project.startDate).toLocaleDateString("pt-BR")}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(project)}>
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(project.id)}>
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
                <p className="text-muted-foreground">Nenhum projeto encontrado</p>
                <Button onClick={handleNewProject} variant="outline" className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeiro Projeto
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
