import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { User, Mail, Phone, Building2, Save, Lock, Camera, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { authService } from "../../services";
import { useAuth } from "../../context/AuthContext";
import { PageContainer, PageHeader } from "../../components/common/StatCard";
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Button, Avatar, Spinner } from "../../components/ui";

export default function TeacherProfile() {
  const { user, setUser } = useAuth();
  const queryClient = useQueryClient();
  const [profile, setProfile] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    photo: user?.photo || "",
    department: user?.department || "",
    designation: user?.designation || "",
  });
  const [passForm, setPassForm] = useState({ currentPassword: "", newPassword: "" });
  const [adminForm, setAdminForm] = useState({ currentPassword: "", email: "", password: "" });
  const isAdmin = user?.role === "admin";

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

  const adminMutation = useMutation({
    mutationFn: authService.updateAdminCredentials,
    onSuccess: (data) => {
      toast.success("Super admin credentials updated. Please sign in again.", { duration: 6000 });
      setAdminForm({ currentPassword: "", email: "", password: "" });
      setUser(data.user);
      localStorage.setItem("finetrack_user", JSON.stringify(data.user));
    },
    onError: (err) => toast.error(err?.message || "Update failed"),
  });

  return (
    <PageContainer>
      <PageHeader title="My Profile" description="Update your personal information and password." icon={User} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Summary */}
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
              <span className="badge bg-primary/10 text-primary border-primary/20 capitalize">{user?.role}</span>
              {user?.department && <span className="badge bg-muted text-muted-foreground border-border">{user.department}</span>}
              {user?.designation && <span className="badge bg-muted text-muted-foreground border-border">{user.designation}</span>}
            </div>
          </CardContent>
        </Card>

        {/* Edit profile */}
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
                <Label>Email {isAdmin ? "(editable)" : "(read-only)"}</Label>
                {isAdmin ? (
                  <Input type="email" value={adminForm.email || user?.email || ""} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} placeholder="you@example.com" />
                ) : (
                  <Input value={user?.email} disabled />
                )}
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
                <Label>Designation</Label>
                <Input value={profile.designation} onChange={(e) => setProfile({ ...profile, designation: e.target.value })} />
              </div>
              <div>
                <Label>Photo URL</Label>
                <Input value={profile.photo} onChange={(e) => setProfile({ ...profile, photo: e.target.value })} placeholder="https://..." />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button onClick={() => {
                if (isAdmin && adminForm.email && adminForm.email.trim().toLowerCase() !== user?.email?.toLowerCase()) {
                  if (!adminForm.currentPassword) { toast.error("Enter your current password to change email."); return; }
                  adminMutation.mutate({ currentPassword: adminForm.currentPassword, email: adminForm.email });
                  return;
                }
                profileMutation.mutate(profile);
              }} disabled={profileMutation.isPending || adminMutation.isPending}>
                {(profileMutation.isPending || adminMutation.isPending) ? <Spinner /> : <><Save className="h-4 w-4" /> Save Changes</>}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Super admin credentials (admin only) */}
        {isAdmin && (
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Super Admin Credentials</CardTitle>
              <p className="text-xs text-muted-foreground">Change the admin login email and password. Your current password is required.</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl">
                <div>
                  <Label>Current Password *</Label>
                  <Input type="password" value={adminForm.currentPassword} onChange={(e) => setAdminForm({ ...adminForm, currentPassword: e.target.value })} />
                </div>
                <div>
                  <Label>New Email</Label>
                  <Input type="email" value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} placeholder={user?.email} />
                </div>
                <div>
                  <Label>New Password</Label>
                  <Input type="password" value={adminForm.password} onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })} placeholder="Leave blank to keep" />
                </div>
              </div>
              <div className="flex justify-end mt-3">
                <Button
                  onClick={() => {
                    if (!adminForm.currentPassword) { toast.error("Current password is required."); return; }
                    if (!adminForm.email?.trim() && !adminForm.password) { toast.error("Enter a new email or password."); return; }
                    adminMutation.mutate(adminForm);
                  }}
                  disabled={adminMutation.isPending}
                >
                  {adminMutation.isPending ? <Spinner /> : <><ShieldCheck className="h-4 w-4" /> Update Admin Credentials</>}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Change password */}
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
