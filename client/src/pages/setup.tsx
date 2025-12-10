import { useState } from "react";
import { useLocation } from "wouter";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Sparkles, TrendingUp, UserSearch, FileText, Loader2, Send } from "lucide-react";
import { cn } from "@/lib/utils";

export default function SetupPage() {
  const [, setLocation] = useLocation();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [query, setQuery] = useState("");

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    setIsAnalyzing(true);
    // Simulate API call
    setTimeout(() => {
      setIsAnalyzing(false);
      setLocation("/monitor");
    }, 1500);
  };

  const quickActions = [
    { icon: TrendingUp, label: "What's trending in Sales?", query: "Analyze trending topics in B2B Sales" },
    { icon: UserSearch, label: "Find new prospects", query: "Find VP Sales posting about attribution" },
    { icon: FileText, label: "Draft a post", query: "Draft a thought leadership post about AI" },
    { icon: Sparkles, label: "Analyze my profile", query: "Analyze my authority score" },
  ];

  return (
    <Layout>
      <div className="h-full flex flex-col items-center justify-center p-4 md:p-8 max-w-4xl mx-auto w-full animate-in fade-in zoom-in-95 duration-500">
        
        {/* Hero Section */}
        <div className="text-center space-y-4 mb-10 md:mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-2">
            <Sparkles className="w-3 h-3" />
            <span>AI-Powered Authority Engine</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-heading font-bold text-foreground tracking-tight">
            Ready to drive breakthrough <br className="hidden md:block"/>
            <span className="text-primary">LinkedIn Sales?</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Don't wait any longer to take your LinkedIn outreach to the next level.
            Ask 15signals to analyze, monitor, or draft for you.
          </p>
        </div>

        {/* Chat Interface */}
        <div className="w-full max-w-2xl mx-auto space-y-8">
          <form onSubmit={handleAnalyze} className="relative group">
            <div className="absolute inset-0 bg-primary/20 blur-xl rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="relative flex items-center bg-background border border-border shadow-lg rounded-2xl p-2 focus-within:ring-2 focus-within:ring-primary/20 transition-all">
              <Input 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask 15signals to analyze a topic, profile, or draft a post..." 
                className="flex-1 border-none shadow-none focus-visible:ring-0 text-lg py-6 px-4 bg-transparent placeholder:text-muted-foreground/50"
              />
              <Button 
                type="submit" 
                size="icon" 
                className={cn(
                  "h-12 w-12 rounded-xl transition-all duration-300",
                  query.trim() ? "bg-primary text-primary-foreground scale-100" : "bg-muted text-muted-foreground scale-90 opacity-50"
                )}
                disabled={!query.trim() || isAnalyzing}
              >
                {isAnalyzing ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <ArrowRight className="h-5 w-5" />
                )}
              </Button>
            </div>
          </form>

          {/* Quick Actions (Buttons at the bottom) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={() => setQuery(action.query)}
                className="flex flex-col items-center justify-center gap-3 p-4 rounded-xl border border-border/60 bg-card hover:bg-muted/50 hover:border-primary/20 hover:shadow-sm transition-all duration-200 group text-center h-full"
              >
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                  <action.icon className="w-5 h-5 text-muted-foreground group-hover:text-primary" />
                </div>
                <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground">
                  {action.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-16 text-center">
          <p className="text-xs text-muted-foreground">
            Powered by 15signals AI • <span className="hover:text-primary cursor-pointer transition-colors">Privacy Policy</span> • <span className="hover:text-primary cursor-pointer transition-colors">Help Center</span>
          </p>
        </div>
      </div>
    </Layout>
  );
}
