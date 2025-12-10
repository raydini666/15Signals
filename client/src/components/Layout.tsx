import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Settings, 
  MessageSquarePlus, 
  BarChart2, 
  UserCircle, 
  Menu,
  X,
  Search,
  PenTool,
  LogOut,
  TrendingUp,
  Globe,
  Brain,
  Trophy,
  Users
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import logo from "@assets/image_1765383415700.png";

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const navItems = [
    { href: "/setup", label: "New Strategy", icon: MessageSquarePlus },
    { href: "/monitor", label: "Monitor", icon: LayoutDashboard },
    { href: "/trending", label: "Trending", icon: TrendingUp },
    { href: "/engage", label: "Engage", icon: Globe },
    { href: "/pod", label: "Pod", icon: Users },
    { href: "/training", label: "Training", icon: Brain },
    { href: "/performance", label: "Performance", icon: Trophy },
    { href: "/analysis", label: "Saved Analysis", icon: BarChart2 },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6 pb-2">
        <div className="flex items-center mb-8">
          <img 
            src={logo} 
            alt="15signals" 
            className="h-8 w-auto object-contain"
          />
        </div>
        
        <div className="relative mb-6">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search..." className="pl-9 bg-background border-border/50" />
        </div>
      </div>

      <div className="flex-1 px-3 space-y-1">
        {navItems.map((item) => (
          <Link 
            key={item.href} 
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group",
              location === item.href || (item.href === "/setup" && location === "/")
                ? "bg-secondary text-secondary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <item.icon className={cn(
              "w-4 h-4 transition-colors",
              location === item.href || (item.href === "/setup" && location === "/")
                ? "text-secondary-foreground" 
                : "text-muted-foreground group-hover:text-foreground"
            )} />
            {item.label}
          </Link>
        ))}
      </div>

      <div className="p-4 mt-auto border-t border-border/50">
        <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors">
          <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center text-primary font-bold border border-red-200">
            AR
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-medium truncate text-foreground">Alex Rivera</p>
            <p className="text-xs text-muted-foreground truncate">alex@15signals.com</p>
          </div>
          <LogOut className="w-4 h-4 text-muted-foreground hover:text-foreground" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background font-sans text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 border-r border-border/60 bg-sidebar h-screen sticky top-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="shadow-sm">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72">
            <SidebarContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
