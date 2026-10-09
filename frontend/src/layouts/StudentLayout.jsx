import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Gavel, Wallet, Bell, User, LogOut, Menu, X, Moon, Sun, GraduationCap, ChevronDown,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Avatar } from "../components/ui";
import { cn } from "../utils";

const navItems = [
  { to: "/student", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/student/penalties", label: "My Penalties", icon: Gavel },
  { to: "/student/payments", label: "Payments", icon: Wallet },
  { to: "/student/notices", label: "Notices", icon: Bell },
];

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, institution } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-border">
        <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/30">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <p className="font-bold text-base leading-tight">{institution?.institutionName || "FineTrack"}</p>
          <p className="text-xs text-muted-foreground">Student Portal</p>
        </div>
      </div>

      <div className="px-5 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <Avatar name={user?.name} src={user?.photo} className="h-12 w-12 text-base" />
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.studentId} • {user?.department}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => cn("nav-link", isActive && "nav-link-active")}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <NavLink to="/student/profile" className="nav-link">
          <User className="h-4 w-4" /> My Profile
        </NavLink>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background gradient-bg">
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-border bg-card/60 backdrop-blur-xl z-30">
        <SidebarContent />
      </aside>

      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="lg:hidden fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-card/70 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-lg p-2 hover:bg-accent transition-colors"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="text-lg font-semibold hidden sm:block">Student Portal</h1>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={toggleTheme} className="rounded-lg p-2 hover:bg-accent transition-colors">
                {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
              <div className="relative">
                <button
                  onClick={() => setUserMenu((s) => !s)}
                  className="flex items-center gap-2 rounded-lg p-1.5 pr-2 hover:bg-accent transition-colors"
                >
                  <Avatar name={user?.name} src={user?.photo} className="h-8 w-8 text-sm" />
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </button>
                {userMenu && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setUserMenu(false)} />
                    <div className="absolute right-0 mt-2 w-48 rounded-xl border border-border bg-card shadow-lg z-20 overflow-hidden">
                      <button
                        onClick={() => { setUserMenu(false); navigate("/student/profile"); }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-accent text-left"
                      >
                        <User className="h-4 w-4" /> Profile
                      </button>
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-accent text-left text-destructive"
                      >
                        <LogOut className="h-4 w-4" /> Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-[1200px] mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
