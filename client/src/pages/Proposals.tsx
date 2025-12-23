import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { 
  Plus, 
  Search, 
  FileText, 
  Send, 
  Eye, 
  Download,
  Loader2,
  Clock,
  CheckCircle,
  XCircle,
  Mail
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  rascunho: { label: "Rascunho", color: "bg-gray-100 text-gray-800", icon: FileText },
  enviada: { label: "Enviada", color: "bg-blue-100 text-blue-800", icon: Send },
  visualizada: { label: "Visualizada", color: "bg-purple-100 text-purple-800", icon: Eye },
  aprovada: { label: "Aprovada", color: "bg-green-100 text-green-800", icon: CheckCircle },
  rejeitada: { label: "Rejeitada", color: "bg-red-100 text-red-800", icon: XCircle },
  expirada: { label: "Expirada", color: "bg-orange-100 text-orange-800", icon: Clock },
};

export default function Proposals() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedBudgetId, setSelectedBudgetId] = useState<string>("");

  const utils = trpc.useUtils();
  const { data: proposals, isLoading } = trpc.proposals.list.useQuery();
  const { data: budgets } = trpc.budgets.list.useQuery({ projectId: undefined });
  const { data: templates } = trpc.proposalTemplates.list.useQuery();

  const createMutation = trpc.proposals.create.useMutation({
    onSuccess: () => {
      utils.proposals.list.invalidate();
      toast.success("Proposta criada com sucesso!");
      setIsCreateDialogOpen(false);
      setSelectedBudgetId("");
    },
    onError: () => {
      toast.error("Erro ao criar proposta");
    },
  });

  const sendMutation = trpc.proposals.sendEmail.useMutation({
    onSuccess: () => {
      utils.proposals.list.invalidate();
      toast.success("Proposta enviada com sucesso!");
    },
    onError: () => {
      toast.error("Erro ao enviar proposta");
    },
  });

  const handleCreate = async () => {
    if (!selectedBudgetId) {
      toast.error("Selecione um orçamento");
      return;
    }

    try {
      await createMutation.mutateAsync({
        budgetId: parseInt(selectedBudgetId),
        templateId: templates?.[0]?.id,
      });
    } catch (error) {
      // Error handled in mutation
    }
  };

  const handleSend = async (proposalId: number, email: string) => {
    if (!email) {
      toast.error("Cliente não possui email cadastrado");
      return;
    }
    try {
      await sendMutation.mutateAsync({ id: proposalId, email });
    } catch (error) {
      // Error handled in mutation
    }
  };

  const formatCurrency = (value: string | number) => {
    const numValue = typeof value === "string" ? parseFloat(value) : value;
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(numValue);
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("pt-BR");
  };

  const stats = {
    total: proposals?.length || 0,
    enviadas: proposals?.filter(p => p.status === "enviada").length || 0,
    aprovadas: proposals?.filter(p => p.status === "aprovada").length || 0,
    pendentes: proposals?.filter(p => ["rascunho", "enviada", "visualizada"].includes(p.status)).length || 0,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Propostas Comerciais</h1>
            <p className="text-muted-foreground mt-1">
              Gerencie suas propostas e acompanhe o status de cada uma
            </p>
          </div>
          <Button onClick={() => setIsCreateDialogOpen(true)} size="lg">
            <Plus className="w-4 h-4 mr-2" />
            Nova Proposta
          </Button>
        </div>

        <div className="grid grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Enviadas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">{stats.enviadas}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Aprovadas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.aprovadas}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pendentes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{stats.pendentes}</div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por número ou cliente..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filtrar por status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  <SelectItem value="rascunho">Rascunho</SelectItem>
                  <SelectItem value="enviada">Enviada</SelectItem>
                  <SelectItem value="visualizada">Visualizada</SelectItem>
                  <SelectItem value="aprovada">Aprovada</SelectItem>
                  <SelectItem value="rejeitada">Rejeitada</SelectItem>
                  <SelectItem value="expirada">Expirada</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lista de Propostas</CardTitle>
            <CardDescription>
              {proposals?.length || 0} proposta(s) encontrada(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : proposals && proposals.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Número</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Validade</TableHead>
                    <TableHead>Criada em</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {proposals.map((proposal: any) => {
                    const status = statusConfig[proposal.status] || statusConfig.rascunho;
                    const StatusIcon = status.icon;
                    return (
                      <TableRow key={proposal.id}>
                        <TableCell className="font-mono font-medium">
                          {proposal.proposalNumber}
                        </TableCell>
                        <TableCell className="font-medium">
                          {formatCurrency(proposal.totalValue)}
                        </TableCell>
                        <TableCell>
                          <Badge className={`${status.color} gap-1`}>
                            <StatusIcon className="w-3 h-3" />
                            {status.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {proposal.validUntil ? formatDate(proposal.validUntil) : "-"}
                        </TableCell>
                        <TableCell>{formatDate(proposal.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toast.info("Visualização de PDF em desenvolvimento")}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toast.info("Download de PDF em desenvolvimento")}
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                            {proposal.status === "rascunho" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSend(proposal.id, "")}
                                disabled={sendMutation.isPending}
                              >
                                <Mail className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Nenhuma proposta encontrada</p>
                <Button
                  onClick={() => setIsCreateDialogOpen(true)}
                  variant="outline"
                  className="mt-4"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeira Proposta
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova Proposta Comercial</DialogTitle>
              <DialogDescription>
                Selecione um orçamento para gerar a proposta
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Orçamento</Label>
                <Select value={selectedBudgetId} onValueChange={setSelectedBudgetId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um orçamento" />
                  </SelectTrigger>
                  <SelectContent>
                    {budgets?.map((budget: any) => (
                      <SelectItem key={budget.id} value={budget.id.toString()}>
                        {budget.name} - {formatCurrency(budget.total)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleCreate} disabled={createMutation.isPending || !selectedBudgetId}>
                {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Criar Proposta
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
