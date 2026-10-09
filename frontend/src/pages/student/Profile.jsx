import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { User, Mail, Phone, Building2, GraduationCap, Save, Lock, Camera, Hash } from "lucide-react";
import toast from "react-hot-toast";
import { authService } from "../../services";
import { useAuth } from "../../context/AuthContext";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Button, Avatar, Spinner, Badge } from "../../components/ui";

export default function StudentProfile() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    photo: user?.photo || "",
    department: user?.department || "",
    semester: user?.semester || "",
    batch: user?.batch || "",
  });
  const [passForm, setPassForm] = useState({ currentPassword: "", newPassword: "" });

  const profileMutation = useMutation({
    mutationFn: authService.updateProfile,
    onSuccess: (data) => {
      toast.success("Profile updated.");
      setUser(data.user);
      localStorage.setItem("finetrack_user", JSON.stringify(data.user));
    },
    onError: (err) => toast.error(err?.message || "Update failed"),
  });

  const passMutation = useMutation({
    mutationFn: authService.changePassword,
    onSuccess: () => {
      toast.success("Password changed.");
      setPassForm({ currentPassword: "", newPassword: "" });
    },
    onError: (err) => toast.error(err?.message || "Password change failed"),
  });

  return (
    <PageContainer>
      <PageHeader title="My Profile" description="Update your personal information and password." icon={User} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center text-center">
            <div className="relative">
              <Avatar name={user?.name} src={profile.photo} className="h-24 w-24 text-3xl" />
              <button
                onClick={() => {
                  const url = prompt("Enter photo URL:");
                  if (url) setProfile({ ...profile, photo: url });
                }}
                className="absolute bottom-0 right-0 rounded-full bg-primary p-2 text-primary-foreground shadow-lg"
              >
                <Camera className="h-3 w-3" />
              </button>
            </div>
            <h2 className="mt-3 font-bold text-lg">{user?.name}</h2>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
            <div className="mt-2 flex flex-wrap gap-2 justify-center">
              <Badge variant="info">{user?.department}</Badge>
              <Badge variant="muted">Sem {user?.semester}</Badge>
              <Badge variant="muted">Batch {user?.batch}</Badge>
            </div>
            <div className="mt-4 w-full space-y-2 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground"><Hash className="h-4 w-4" /> {user?.studentId}</div>
              <div className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" /> {user?.email}</div>
              {user?.phone && <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" /> {user.phone}</div>}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Full Name</Label>
                <Input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
              </div>
              <div>
                <Label>Phone</Label>
                <Input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </div>
              <div>
                <Label>Department</Label>
                <Input value={profile.department} onChange={(e) => setProfile({ ...profile, department: e.target.value })} />
              </div>
              <div>
                <Label>Semester</Label>
                <Input type="number" value={profile.semester} onChange={(e) => setProfile({ ...profile, semester: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Batch</Label>
                <Input value={profile.batch} onChange={(e) => setProfile({ ...profile, batch: e.target.value })} />
              </div>
              <div>
                <Label>Photo URL</Label>
                <Input value={profile.photo} onChange={(e) => setProfile({ ...profile, photo: e.target.value })} placeholder="https://..." />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button onClick={() => profileMutation.mutate(profile)} disabled={profileMutation.isPending}>
                {profileMutation.isPending ? <Spinner /> : <><Save className="h-4 w-4" /> Save Changes</>}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Lock className="h-4 w-4" /> Change Password</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
              <div>
                <Label>Current Password</Label>
                <Input type="password" value={passForm.currentPassword} onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })} />
              </div>
              <div>
                <Label>New Password</Label>
                <Input type="password" value={passForm.newPassword} onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end mt-3">
              <Button
                onClick={() => {
                  if (!passForm.currentPassword || !passForm.newPassword) { toast.error("Both fields required."); return; }
                  if (passForm.newPassword.length < 6) { toast.error("Min 6 characters."); return; }
                  passMutation.mutate(passForm);
                }}
                disabled={passMutation.isPending}
              >
                {passMutation.isPending ? <Spinner /> : "Change Password"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
