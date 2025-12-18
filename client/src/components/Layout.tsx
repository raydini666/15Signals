import { Link, useLocation } from "wouter";
import { 
  PiSquaresFour, 
  PiGear, 
  PiChatCircle, 
  PiChartBar, 
  PiUserCircle, 
  PiList,
  PiX,
  PiMagnifyingGlass,
  PiPenNib,
  PiSignOut,
  PiTrendUp,
  PiGlobe,
  PiStudent,
  PiTrophy,
  PiUsers,
  PiShieldCheck,
  PiCaretLeft,
  PiCaretRight,
  PiNotePencil,
  PiAddressBook,
  PiChartLineUp,
  PiLightning
} from "react-icons/pi";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import logo from "@assets/image_1765383415700.png";

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navItems = [
    { href: "/setup", label: "New Strategy", icon: PiChatCircle },
    { href: "/monitor", label: "Monitor", icon: PiSquaresFour },
    { href: "/my-posts", label: "My Posts", icon: PiNotePencil },
    { href: "/connections", label: "Connections", icon: PiAddressBook },
    { href: "/engagement-analysis", label: "Engagement", icon: PiLightning },
    { href: "/analytics", label: "Analytics", icon: PiChartLineUp },
    { href: "/trending", label: "Trending", icon: PiTrendUp },
    { href: "/engage", label: "Discovery", icon: PiGlobe },
    { href: "/pod", label: "Pod", icon: PiUsers },
    { href: "/training", label: "Training", icon: PiStudent },
    { href: "/performance", label: "Performance", icon: PiTrophy },
    { href: "/settings", label: "Settings", icon: PiGear },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-secondary text-secondary-foreground transition-all duration-300">
      <div className={cn("p-6 pb-2 flex flex-col", isCollapsed && "items-center px-2")}>
        <div className="flex items-center justify-between mb-8 w-full">
          {!isCollapsed && (
            <img 
              src={logo} 
              alt="15signals" 
              className="h-8 w-auto object-contain brightness-0 invert"
            />
          )}
          {isCollapsed && (
             <div className="w-8 h-8 rounded bg-white text-secondary flex items-center justify-center font-bold text-xl">
               15
             </div>
          )}
        </div>
        
        {!isCollapsed ? (
          <div className="relative mb-6">
            <PiMagnifyingGlass className="absolute left-2.5 top-2.5 h-4 w-4 text-secondary-foreground/60" />
            <Input placeholder="Search..." className="pl-9 bg-secondary-foreground/10 border-secondary-foreground/20 text-secondary-foreground placeholder:text-secondary-foreground/50 focus-visible:ring-secondary-foreground/30" />
          </div>
        ) : (
          <div className="mb-6 flex justify-center">
             <Button variant="ghost" size="icon" className="text-secondary-foreground hover:bg-secondary-foreground/10">
               <PiMagnifyingGlass className="h-5 w-5" />
             </Button>
          </div>
        )}
      </div>

      <div className="flex-1 px-3 space-y-1">
        {navItems.map((item) => (
          <Link 
            key={item.href} 
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group",
              isCollapsed && "justify-center px-2",
              location === item.href || (item.href === "/setup" && location === "/")
                ? "bg-white text-secondary shadow-sm"
                : "text-secondary-foreground/80 hover:bg-secondary-foreground/10 hover:text-secondary-foreground"
            )}
            title={isCollapsed ? item.label : undefined}
          >
            <item.icon className={cn(
              "w-4 h-4 transition-colors",
              location === item.href || (item.href === "/setup" && location === "/")
                ? "text-secondary" 
                : "text-secondary-foreground/80 group-hover:text-secondary-foreground"
            )} />
            {!isCollapsed && item.label}
          </Link>
        ))}
      </div>

      <div className="p-4 mt-auto border-t border-secondary-foreground/20">
        {!isCollapsed ? (
          <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary-foreground/10 cursor-pointer transition-colors mb-2">
            <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-secondary font-bold border border-white/20">
              AR
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate text-secondary-foreground">Alex Rivera</p>
              <p className="text-xs text-secondary-foreground/70 truncate">alex@15signals.com</p>
            </div>
            <PiSignOut className="w-4 h-4 text-secondary-foreground/70 hover:text-secondary-foreground" />
          </div>
        ) : (
           <div className="flex flex-col items-center gap-4 mb-2">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-secondary font-bold text-xs">
                AR
              </div>
           </div>
        )}
        
        <div className={cn("flex", isCollapsed ? "justify-center" : "justify-end")}>
           <Button 
             variant="ghost" 
             size="sm" 
             className="text-secondary-foreground/70 hover:text-secondary-foreground hover:bg-secondary-foreground/10"
             onClick={() => setIsCollapsed(!isCollapsed)}
           >
             {isCollapsed ? <PiCaretRight className="w-4 h-4" /> : <PiCaretLeft className="w-4 h-4" />}
           </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background font-sans text-foreground">
      {/* Desktop Sidebar */}
      <aside className={cn(
        "hidden md:block border-r border-border/60 bg-secondary h-screen sticky top-0 transition-all duration-300 ease-in-out",
        isCollapsed ? "w-20" : "w-64"
      )}>
        <SidebarContent />
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-background/95 backdrop-blur-sm border-b z-40 flex items-center px-4">
        <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="mr-3">
              <PiList className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72">
            <SidebarContent />
          </SheetContent>
        </Sheet>
        <img 
          src={logo} 
          alt="15signals" 
          className="h-6 w-auto object-contain"
        />
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto pt-16 md:pt-0">
          {children}
        </div>
      </main>
    </div>
  );
}
