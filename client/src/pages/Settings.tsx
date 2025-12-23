import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { 
  Building2, 
  Palette, 
  FileText, 
  Key, 
  Loader2,
  Save,
  Upload,
  Plus,
  Trash2,
  Copy
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function Settings() {
  const [companyName, setCompanyName] = useState("");
  const [companyDocument, setCompanyDocument] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#0D4F6A");
  const [secondaryColor, setSecondaryColor] = useState("#19A974");

  const utils = trpc.useUtils();
  const { data: settings, isLoading } = trpc.settings.get.useQuery();
  const { data: apiKeys } = trpc.apiKeys.list.useQuery();

  const updateMutation = trpc.settings.update.useMutation({
    onSuccess: () => {
      utils.settings.get.invalidate();
      toast.success("Configurações salvas com sucesso!");
    },
    onError: () => {
      toast.error("Erro ao salvar configurações");
    },
  });

  const createApiKeyMutation = trpc.apiKeys.create.useMutation({
    onSuccess: () => {
      utils.apiKeys.list.invalidate();
      toast.success("Chave de API criada com sucesso!");
    },
    onError: () => {
      toast.error("Erro ao criar chave de API");
    },
  });

  const deleteApiKeyMutation = trpc.apiKeys.delete.useMutation({
    onSuccess: () => {
      utils.apiKeys.list.invalidate();
      toast.success("Chave de API revogada!");
    },
    onError: () => {
      toast.error("Erro ao revogar chave de API");
    },
  });

  useEffect(() => {
    if (settings) {
      setCompanyName(settings.companyName || "");
      setCompanyDocument(settings.document || "");
      setCompanyEmail(settings.email || "");
      setCompanyPhone(settings.phone || "");
      setCompanyAddress(settings.address || "");
      setCompanyWebsite("");
      setPrimaryColor(settings.primaryColor || "#0D4F6A");
      setSecondaryColor(settings.secondaryColor || "#19A974");
    }
  }, [settings]);

  const handleSaveCompany = async () => {
    try {
      await updateMutation.mutateAsync({
        companyName,
        document: companyDocument,
        email: companyEmail,
        phone: companyPhone,
        address: companyAddress,
        primaryColor,
        secondaryColor,
      });
    } catch (error) {
      // Error handled in mutation
    }
  };

  const handleCreateApiKey = async () => {
    const name = prompt("Nome da chave de API:");
    if (!name) return;
    
    try {
      await createApiKeyMutation.mutateAsync({ name });
    } catch (error) {
      // Error handled in mutation
    }
  };

  const handleDeleteApiKey = async (id: number) => {
    if (!confirm("Tem certeza que deseja revogar esta chave de API?")) return;
    
    try {
      await deleteApiKeyMutation.mutateAsync({ id });
    } catch (error) {
      // Error handled in mutation
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copiado para a área de transferência!");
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Configurações</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie as configurações do sistema e da sua empresa
          </p>
        </div>

        <Tabs defaultValue="company" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
            <TabsTrigger value="company" className="gap-2">
              <Building2 className="w-4 h-4" />
              <span className="hidden sm:inline">Empresa</span>
            </TabsTrigger>
            <TabsTrigger value="branding" className="gap-2">
              <Palette className="w-4 h-4" />
              <span className="hidden sm:inline">Branding</span>
            </TabsTrigger>
            <TabsTrigger value="templates" className="gap-2">
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">Templates</span>
            </TabsTrigger>
            <TabsTrigger value="api" className="gap-2">
              <Key className="w-4 h-4" />
              <span className="hidden sm:inline">API</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="company">
            <Card>
              <CardHeader>
                <CardTitle>Dados da Empresa</CardTitle>
                <CardDescription>
                  Informações que aparecerão nas propostas e documentos
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Nome da Empresa</Label>
                    <Input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Sua Empresa Ltda"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>CNPJ</Label>
                    <Input
                      value={companyDocument}
                      onChange={(e) => setCompanyDocument(e.target.value)}
                      placeholder="00.000.000/0001-00"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={companyEmail}
                      onChange={(e) => setCompanyEmail(e.target.value)}
                      placeholder="contato@empresa.com.br"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Telefone</Label>
                    <Input
                      value={companyPhone}
                      onChange={(e) => setCompanyPhone(e.target.value)}
                      placeholder="(11) 99999-9999"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Endereço</Label>
                  <Textarea
                    value={companyAddress}
                    onChange={(e) => setCompanyAddress(e.target.value)}
                    placeholder="Rua, número, bairro, cidade - UF"
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Website</Label>
                  <Input
                    value={companyWebsite}
                    onChange={(e) => setCompanyWebsite(e.target.value)}
                    placeholder="https://www.empresa.com.br"
                  />
                </div>
                <Button onClick={handleSaveCompany} disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  Salvar Alterações
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="branding">
            <Card>
              <CardHeader>
                <CardTitle>Identidade Visual</CardTitle>
                <CardDescription>
                  Personalize as cores e logo da sua empresa
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Logo da Empresa</Label>
                    <div className="flex items-center gap-4">
                      <div className="w-24 h-24 border-2 border-dashed rounded-lg flex items-center justify-center bg-muted">
                        {settings?.logoUrl ? (
                          <img src={settings.logoUrl} alt="Logo" className="max-w-full max-h-full object-contain" />
                        ) : (
                          <Upload className="w-8 h-8 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <Button variant="outline" onClick={() => toast.info("Upload de logo em desenvolvimento")}>
                          <Upload className="w-4 h-4 mr-2" />
                          Enviar Logo
                        </Button>
                        <p className="text-xs text-muted-foreground mt-2">
                          PNG ou JPG, máximo 2MB
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Cor Primária</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="w-12 h-10 p-1 cursor-pointer"
                      />
                      <Input
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        placeholder="#0D4F6A"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Cor Secundária</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={secondaryColor}
                        onChange={(e) => setSecondaryColor(e.target.value)}
                        className="w-12 h-10 p-1 cursor-pointer"
                      />
                      <Input
                        value={secondaryColor}
                        onChange={(e) => setSecondaryColor(e.target.value)}
                        placeholder="#19A974"
                      />
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-lg border">
                  <p className="text-sm font-medium mb-2">Pré-visualização</p>
                  <div className="flex gap-2">
                    <div 
                      className="w-20 h-10 rounded flex items-center justify-center text-white text-sm"
                      style={{ backgroundColor: primaryColor }}
                    >
                      Primária
                    </div>
                    <div 
                      className="w-20 h-10 rounded flex items-center justify-center text-white text-sm"
                      style={{ backgroundColor: secondaryColor }}
                    >
                      Secundária
                    </div>
                  </div>
                </div>
                <Button onClick={handleSaveCompany} disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  Salvar Alterações
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="templates">
            <Card>
              <CardHeader>
                <CardTitle>Templates de Propostas</CardTitle>
                <CardDescription>
                  Gerencie os modelos de propostas comerciais
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Editor de templates em desenvolvimento</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Em breve você poderá criar e personalizar templates de propostas
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="api">
            <Card>
              <CardHeader>
                <CardTitle>Chaves de API</CardTitle>
                <CardDescription>
                  Gerencie as chaves de acesso para integrações externas
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={handleCreateApiKey} disabled={createApiKeyMutation.isPending}>
                  {createApiKeyMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  Nova Chave de API
                </Button>

                {apiKeys && apiKeys.length > 0 ? (
                  <div className="space-y-2">
                    {apiKeys.map((key: any) => (
                      <div key={key.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-medium">{key.name}</p>
                          <p className="text-sm text-muted-foreground font-mono">
                            {key.key.substring(0, 20)}...
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Criada em {new Date(key.createdAt).toLocaleDateString("pt-BR")}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(key.key)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteApiKey(key.id)}
                            disabled={deleteApiKeyMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 border rounded-lg">
                    <Key className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">Nenhuma chave de API criada</p>
                  </div>
                )}

                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm font-medium">Documentação da API</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Use as chaves de API para integrar o OrçamentISA com outros sistemas.
                    A documentação completa estará disponível em breve.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
