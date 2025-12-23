import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { 
  FileText, 
  DollarSign, 
  TrendingUp, 
  BarChart3, 
  Loader2,
  Users,
  FolderKanban,
  Plus
} from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: stats, isLoading } = trpc.dashboard.stats.useQuery();

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const pipelineData = stats?.pipeline || {};
  const totalProposals = Object.values(pipelineData).reduce((a, b) => a + b, 0);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              Visão geral dos seus orçamentos e propostas
            </p>
          </div>
          <Link href="/budgets">
            <Button size="lg" className="gap-2">
              <Plus className="w-4 h-4" />
              Novo Orçamento
            </Button>
          </Link>
        </div>

        {/* KPIs */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Propostas em Aberto</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.openProposals || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Aguardando resposta do cliente
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Faturamento MTD</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(stats?.monthlyRevenue || 0)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Mês atual (propostas aprovadas)
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(stats?.avgTicket || 0)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Média de propostas aprovadas
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total no Pipeline</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalProposals}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Propostas em todos os estágios
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Pipeline de Vendas */}
          <Card>
            <CardHeader>
              <CardTitle>Pipeline de Vendas</CardTitle>
              <CardDescription>Status das propostas por estágio</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(pipelineData).length > 0 ? (
                  Object.entries(pipelineData).map(([status, count]) => {
                    const percentage = totalProposals > 0 ? (count / totalProposals) * 100 : 0;
                    const statusLabels: Record<string, string> = {
                      rascunho: "Rascunho",
                      enviada: "Enviada",
                      visualizada: "Visualizada",
                      aprovada: "Aprovada",
                      recusada: "Recusada",
                    };

                    return (
                      <div key={status} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">
                            {statusLabels[status] || status}
                          </span>
                          <span className="text-muted-foreground">
                            {count} ({percentage.toFixed(0)}%)
                          </span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    Nenhuma proposta encontrada
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Ações Rápidas */}
          <Card>
            <CardHeader>
              <CardTitle>Ações Rápidas</CardTitle>
              <CardDescription>Acesse rapidamente as funcionalidades principais</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                <Link href="/clients">
                  <Button variant="outline" className="w-full justify-start gap-3 h-auto py-4">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">Gerenciar Clientes</div>
                      <div className="text-sm text-muted-foreground">
                        Cadastrar e visualizar clientes
                      </div>
                    </div>
                  </Button>
                </Link>

                <Link href="/projects">
                  <Button variant="outline" className="w-full justify-start gap-3 h-auto py-4">
                    <div className="p-2 bg-secondary/10 rounded-lg">
                      <FolderKanban className="h-5 w-5 text-secondary" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">Gerenciar Projetos</div>
                      <div className="text-sm text-muted-foreground">
                        Criar e acompanhar projetos
                      </div>
                    </div>
                  </Button>
                </Link>

                <Link href="/catalog">
                  <Button variant="outline" className="w-full justify-start gap-3 h-auto py-4">
                    <div className="p-2 bg-accent/10 rounded-lg">
                      <BarChart3 className="h-5 w-5 text-accent" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">Catálogo de Itens</div>
                      <div className="text-sm text-muted-foreground">
                        Gerenciar itens e serviços
                      </div>
                    </div>
                  </Button>
                </Link>

                <Link href="/budgets">
                  <Button className="w-full justify-start gap-3 h-auto py-4">
                    <div className="p-2 bg-white/20 rounded-lg">
                      <DollarSign className="h-5 w-5" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">Criar Orçamento</div>
                      <div className="text-sm opacity-90">
                        Novo orçamento para cliente
                      </div>
                    </div>
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
