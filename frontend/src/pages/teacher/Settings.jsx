import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Settings as SettingsIcon, Save, Building2, DollarSign, Scale, Palette, Moon, Sun, Database } from "lucide-react";
import toast from "react-hot-toast";
import { settingsService } from "../../services";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Skeleton } from "../../components/ui";
import BannerManager from "../../components/common/BannerManager";
import { Images } from "lucide-react";

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [form, setForm] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["settings"],
    queryFn: settingsService.get,
  });

  useEffect(() => {
    if (data) {
      setForm({
        institutionName: data.institutionName || "",
        logo: data.logo || "",
        currency: data.currency || "BDT",
        currencySymbol: data.currencySymbol || "৳",
        address: data.address || "",
        contactEmail: data.contactEmail || "",
        contactPhone: data.contactPhone || "",
        academicYear: data.academicYear || "",
        theme: data.theme || "light",
        penaltyRules: {
          chocolatePerClassMiss: data.penaltyRules?.chocolatePerClassMiss ?? 1,
          kacchiPerClassTestMiss: data.penaltyRules?.kacchiPerClassTestMiss ?? 1,
          duckPerAPlus: data.penaltyRules?.duckPerAPlus ?? 2,
          moneyPerLabMiss: data.penaltyRules?.moneyPerLabMiss ?? 2666.66,
          presentationFee: data.penaltyRules?.presentationFee ?? 200,
        },
      });
      // Cache rules for the frontend penalty preview
      localStorage.setItem("finetrack_rules", JSON.stringify(data.penaltyRules || {}));
    }
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: settingsService.update,
    onSuccess: () => {
      toast.success("Settings saved.");
      queryClient.invalidateQueries(["settings"]);
    },
    onError: (err) => toast.error(err?.message || "Save failed"),
  });

  const handleSave = () => {
    if (!form) return;
    updateMutation.mutate(form);
  };

  if (isLoading || !form) {
    return (
      <PageContainer>
        <PageHeader title="Settings" icon={SettingsIcon} />
        <Card><CardContent><Skeleton className="h-64 w-full" /></CardContent></Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader title="Settings" description="Configure institution, currency, penalty rules & theme." icon={SettingsIcon}>
        <Button onClick={handleSave} disabled={updateMutation.isPending}>
          <Save className="h-4 w-4" /> Save Changes
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Building2 className="h-4 w-4" /> Institution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Institution Name</Label>
              <Input value={form.institutionName} onChange={(e) => setForm({ ...form, institutionName: e.target.value })} />
            </div>
            <div>
              <Label>Logo URL</Label>
              <Input value={form.logo} onChange={(e) => setForm({ ...form, logo: e.target.value })} placeholder="https://..." />
            </div>
            <div>
              <Label>Address</Label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Contact Email</Label>
                <Input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
              </div>
              <div>
                <Label>Contact Phone</Label>
                <Input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
              </div>
            </div>
            <div>
              <Label>Academic Year</Label>
              <Input value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><DollarSign className="h-4 w-4" /> Currency</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Currency Code</Label>
              <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} placeholder="BDT" />
            </div>
            <div>
              <Label>Currency Symbol</Label>
              <Input value={form.currencySymbol} onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })} placeholder="৳" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Scale className="h-4 w-4" /> Penalty Rules</CardTitle>
            <p className="text-xs text-muted-foreground">Auto-calculation values per unit</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>🍫 Chocolate per Class Miss</Label>
              <Input type="number" step="1" value={form.penaltyRules.chocolatePerClassMiss} onChange={(e) => setForm({ ...form, penaltyRules: { ...form.penaltyRules, chocolatePerClassMiss: Number(e.target.value) } })} />
            </div>
            <div>
              <Label>🍛 Kacchi per Class Test Miss</Label>
              <Input type="number" step="1" value={form.penaltyRules.kacchiPerClassTestMiss} onChange={(e) => setForm({ ...form, penaltyRules: { ...form.penaltyRules, kacchiPerClassTestMiss: Number(e.target.value) } })} />
            </div>
            <div>
              <Label>🦆 Ducks per A+</Label>
              <Input type="number" step="1" value={form.penaltyRules.duckPerAPlus} onChange={(e) => setForm({ ...form, penaltyRules: { ...form.penaltyRules, duckPerAPlus: Number(e.target.value) } })} />
            </div>
            <div>
              <Label>🧪 Money per Lab Miss (৳)</Label>
              <Input type="number" step="0.01" value={form.penaltyRules.moneyPerLabMiss} onChange={(e) => setForm({ ...form, penaltyRules: { ...form.penaltyRules, moneyPerLabMiss: Number(e.target.value) } })} />
            </div>
            <div>
              <Label>🎤 Presentation Fee (৳)</Label>
              <Input type="number" step="0.01" value={form.penaltyRules.presentationFee} onChange={(e) => setForm({ ...form, penaltyRules: { ...form.penaltyRules, presentationFee: Number(e.target.value) } })} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Palette className="h-4 w-4" /> Appearance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg border border-border">
              <div className="flex items-center gap-2">
                {theme === "dark" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                <div>
                  <p className="font-medium text-sm">Theme</p>
                  <p className="text-xs text-muted-foreground capitalize">{theme} mode</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={toggleTheme}>Toggle</Button>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg border border-border">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                <div>
                  <p className="font-medium text-sm">Database Backup</p>
                  <p className="text-xs text-muted-foreground">Export current dataset</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => toast.success("Backup request received. Use the Reports export for now.")}>Backup</Button>
            </div>
          </CardContent>
        </Card>

        {/* ---- Login slideshow (admin only) ---- */}
        {isAdmin && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Images className="h-4 w-4" /> Login Slides
                <span className="text-xs font-normal text-muted-foreground">
                  — images rotating on the login page's left panel
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <BannerManager />
            </CardContent>
          </Card>
        )}
      </div>
    </PageContainer>
  );
}
