import { Link, useLocation } from "wouter";
import { LayoutDashboard, CreditCard, Receipt, Menu, Bell, Search, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ReactNode } from "react";
import { format } from "date-fns";
import { useAuth, logout } from "@/lib/auth";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "My Cards", href: "/cards", icon: CreditCard },
  { name: "All Bills", href: "/bills", icon: Receipt },
];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function getPageTitle(location: string) {
  if (location === "/") return { title: "Dashboard", subtitle: "Your credit card bills at a glance" };
  if (location.startsWith("/cards/")) return { title: "Card Details", subtitle: "Bill history and card info" };
  if (location === "/cards") return { title: "My Cards", subtitle: "Manage your credit cards" };
  if (location === "/bills") return { title: "All Bills", subtitle: "Track payments and manage dues" };
  return { title: "CardTrack", subtitle: "" };
}

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { title } = getPageTitle(location);
  const today = format(new Date(), "EEEE, MMMM d");
  const { user } = useAuth();
  const displayName = user?.name || user?.email || "Account";
  const firstName = displayName.split(/[@ ]/)[0];

  const NavLinks = () => (
    <>
      {navigation.map((item) => {
        const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
        return (
          <Link
            key={item.name}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm ${
              isActive
                ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            }`}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.name}
          </Link>
        );
      })}
    </>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-sidebar border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center shadow-sm">
            <Receipt className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg text-white">CardTrack</span>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-white hover:bg-sidebar-accent">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle navigation menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 bg-sidebar text-sidebar-foreground border-sidebar-border p-0">
            <div className="p-5 flex items-center gap-3 border-b border-sidebar-border">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Receipt className="h-4 w-4 text-primary-foreground" />
              </div>
              <div>
                <span className="font-bold text-base text-white block">CardTrack</span>
                <span className="text-[10px] text-sidebar-foreground/50 uppercase tracking-wider">Bill Reminder</span>
              </div>
            </div>
            <nav className="flex flex-col gap-1 p-4">
              <NavLinks />
            </nav>
          </SheetContent>
        </Sheet>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-60 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border shrink-0">
        {/* Logo */}
        <div className="p-5 flex items-center gap-3 border-b border-sidebar-border/50">
          <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center shadow-md">
            <Receipt className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <span className="font-bold text-base text-white block leading-tight">CardTrack</span>
            <span className="text-[10px] text-sidebar-foreground/40 uppercase tracking-widest">Bill Reminder</span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/30 px-3 mb-2">Menu</p>
          <NavLinks />
        </nav>

        {/* User */}
        <div className="p-3 border-t border-sidebar-border/50">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0 overflow-hidden">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <User className="h-4 w-4 text-primary" />
              )}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="truncate text-sm font-medium text-sidebar-foreground">{displayName}</p>
              {user?.email && (
                <p className="truncate text-xs text-sidebar-foreground/40">{user.email}</p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              onClick={() => void logout()}
              title="Log out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-[100dvh] overflow-hidden">
        {/* Top bar */}
        <header className="hidden md:flex h-16 items-center justify-between px-8 border-b bg-card/80 backdrop-blur shrink-0">
          <div className="flex flex-col justify-center">
            <p className="text-sm font-semibold text-foreground">{getGreeting()}, {firstName} 👋</p>
            <p className="text-xs text-muted-foreground">{today} · {title}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="rounded-full h-9 w-9">
              <Search className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full h-9 w-9 relative">
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-card" />
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
