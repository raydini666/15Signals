import { useState } from "react";
import { useLocation } from "wouter";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PiArrowRight, PiSparkle, PiTrendUp, PiUserFocus, PiFileText, PiSpinner, PiGlobe, PiArrowUpRight } from "react-icons/pi";
import { cn } from "@/lib/utils";

interface SearchResult {
  id: string;
  title: string;
  description: string;
  url: string;
  source: string;
  publishedAt?: string;
}

export default function SetupPage() {
  const [, setLocation] = useLocation();
  const [isSearching, setIsSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    setIsSearching(true);
    setHasSearched(true);
    
    try {
      const response = await fetch(`/api/intelligence/jina-search?q=${encodeURIComponent(query)}&limit=8`);
      if (response.ok) {
        const data = await response.json();
        setResults(data.results || []);
      } else {
        setResults([]);
      }
    } catch (error) {
      console.error("Search failed:", error);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleResultClick = (result: SearchResult) => {
    setLocation(`/engage?topic=${encodeURIComponent(query)}&url=${encodeURIComponent(result.url)}`);
  };

  const quickActions = [
    { icon: PiTrendUp, label: "find new posts", query: "B2B Sales trends 2025" },
    { icon: PiUserFocus, label: "Find new prospects", query: "VP Sales LinkedIn attribution" },
    { icon: PiFileText, label: "Draft a post", query: "AI thought leadership content" },
    { icon: PiSparkle, label: "Analyze my profile", query: "personal branding strategy" },
  ];

  return (
    <Layout>
      <div className={cn(
        "h-full flex flex-col p-4 md:p-8 max-w-4xl mx-auto w-full animate-in fade-in zoom-in-95 duration-500",
        hasSearched ? "justify-start pt-8" : "items-center justify-center"
      )}>
        
        {/* Hero Section - Compact when searching */}
        <div className={cn(
          "text-center space-y-4 transition-all duration-500",
          hasSearched ? "mb-6" : "mb-10 md:mb-14"
        )}>
          {!hasSearched && (
            <>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-2">
                <PiSparkle className="w-3 h-3" />
                <span>AI-Powered Authority Engine</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-heading font-bold text-foreground tracking-tight">
                Ready to build your <br className="hidden md:block"/>
                <span className="text-primary">Personal Brand?</span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Don't wait any longer to become a recognized thought leader.
                Ask 15signals to analyze, monitor, or draft for you.
              </p>
            </>
          )}
          {hasSearched && (
            <h2 className="text-2xl font-heading font-bold text-foreground">
              Results for "<span className="text-primary">{query}</span>"
            </h2>
          )}
        </div>

        {/* Search Interface */}
        <div className={cn(
          "w-full max-w-2xl mx-auto space-y-6",
          hasSearched ? "" : "space-y-8"
        )}>
          <form onSubmit={handleSearch} className="relative group">
            <div className="absolute inset-0 bg-primary/20 blur-xl rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="relative flex items-center bg-background border border-border shadow-lg rounded-2xl p-2 focus-within:ring-2 focus-within:ring-primary/20 transition-all">
              <Input 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for topics, trends, or content ideas..." 
                className="flex-1 border-none shadow-none focus-visible:ring-0 text-lg py-6 px-4 bg-transparent placeholder:text-muted-foreground/50"
                data-testid="input-search"
              />
              <Button 
                type="submit" 
                size="icon" 
                className={cn(
                  "h-12 w-12 rounded-xl transition-all duration-300",
                  query.trim() ? "bg-primary text-primary-foreground scale-100" : "bg-muted text-muted-foreground scale-90 opacity-50"
                )}
                disabled={!query.trim() || isSearching}
                data-testid="button-search"
              >
                {isSearching ? (
                  <PiSpinner className="h-5 w-5 animate-spin" />
                ) : (
                  <PiArrowRight className="h-5 w-5" />
                )}
              </Button>
            </div>
          </form>

          {/* Search Results */}
          {hasSearched && (
            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
              {isSearching ? (
                <div className="flex items-center justify-center py-12">
                  <PiSpinner className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : results.length > 0 ? (
                results.map((result, index) => (
                  <button
                    key={result.id || index}
                    onClick={() => handleResultClick(result)}
                    className="w-full text-left p-4 rounded-xl border border-border/60 bg-card hover:bg-muted/50 hover:border-primary/30 hover:shadow-md transition-all duration-200 group"
                    data-testid={`card-result-${index}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0 group-hover:bg-primary/10 transition-colors">
                        <PiGlobe className="w-5 h-5 text-muted-foreground group-hover:text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-foreground group-hover:text-primary transition-colors line-clamp-1">
                          {result.title}
                        </h3>
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                          {result.description}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs text-muted-foreground/70 truncate max-w-[200px]">
                            {result.source || new URL(result.url).hostname}
                          </span>
                          <PiArrowUpRight className="w-3 h-3 text-muted-foreground/50 group-hover:text-primary transition-colors" />
                        </div>
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <p>No results found. Try a different search term.</p>
                </div>
              )}
            </div>
          )}

          {/* Quick Actions - Hide when searching */}
          {!hasSearched && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              {quickActions.map((action, index) => (
                <button
                  key={index}
                  onClick={() => setQuery(action.query)}
                  className="flex flex-col items-center justify-center gap-3 p-4 rounded-xl border border-border/60 bg-card hover:bg-muted/50 hover:border-primary/20 hover:shadow-sm transition-all duration-200 group text-center h-full"
                  data-testid={`button-quick-action-${index}`}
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
          )}

          {/* Back to search button when results shown */}
          {hasSearched && !isSearching && (
            <div className="text-center pt-4">
              <button
                onClick={() => {
                  setHasSearched(false);
                  setResults([]);
                  setQuery("");
                }}
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
                data-testid="button-new-search"
              >
                ← Start a new search
              </button>
            </div>
          )}
        </div>

        {/* Footer info - Hide when searching */}
        {!hasSearched && (
          <div className="mt-16 text-center">
            <p className="text-xs text-muted-foreground">
              Powered by 15signals AI • <span className="hover:text-primary cursor-pointer transition-colors">Privacy Policy</span> • <span className="hover:text-primary cursor-pointer transition-colors">Help Center</span>
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
