import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { MOCK_POSTS, DISC_TYPES } from "@/lib/mock-data";
import { api, MonitoredPost, LinkedinAccount } from "@/lib/api";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  MagnifyingGlass, 
  Funnel, 
  ArrowSquareOut, 
  ChatCircle, 
  ThumbsUp,
  LinkedinLogo,
  Spinner,
  Warning
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const DEMO_USER_ID = 1;

function getDiscShortCode(discProfile: string): string {
  if (discProfile.toLowerCase().includes('dominance')) return 'D';
  if (discProfile.toLowerCase().includes('influence')) return 'I';
  if (discProfile.toLowerCase().includes('steadiness')) return 'S';
  if (discProfile.toLowerCase().includes('conscientiousness')) return 'C';
  if (discProfile.length === 1) return discProfile.toUpperCase();
  return 'B';
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export default function MonitorPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("strategic");
  const [discFilter, setDiscFilter] = useState<string | null>(null);

  const { data: linkedinAccounts = [] } = useQuery({
    queryKey: ['linkedin-accounts', DEMO_USER_ID],
    queryFn: () => api.linkedin.getAccounts(DEMO_USER_ID),
  });

  const { data: monitoredPosts = [], isLoading } = useQuery({
    queryKey: ['monitored-posts', DEMO_USER_ID],
    queryFn: () => api.posts.getMonitored(DEMO_USER_ID),
  });

  const hasLinkedInAccount = linkedinAccounts.length > 0;
  const hasRealPosts = monitoredPosts.length > 0;

  const displayPosts = hasRealPosts 
    ? monitoredPosts.map(post => ({
        id: post.id.toString(),
        author: {
          name: post.authorName,
          title: post.authorTitle || '',
          avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(post.authorName)}`,
          company: '',
        },
        content: post.content,
        postedAt: formatTimeAgo(post.postedAt),
        stats: { likes: post.likes, comments: post.comments },
        strategicScore: post.strategicFit,
        fitTags: post.topics,
        discProfile: getDiscShortCode(post.discProfile),
        postUrl: post.postUrl,
      }))
    : MOCK_POSTS.map(post => ({
        ...post,
        postUrl: `https://linkedin.com/posts/${post.id}`,
      }));

  const filteredPosts = displayPosts
    .filter(post => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return post.content.toLowerCase().includes(query) || 
               post.author.name.toLowerCase().includes(query);
      }
      return true;
    })
    .filter(post => {
      if (discFilter) {
        return post.discProfile === discFilter;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'strategic') return b.strategicScore - a.strategicScore;
      if (sortBy === 'comments') return b.stats.comments - a.stats.comments;
      return 0;
    });

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary" data-testid="text-page-title">
              Engagement Monitor
            </h1>
            <p className="text-muted-foreground">
              Prioritized list of high-leverage opportunities based on your authority profile.
            </p>
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <MagnifyingGlass className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search content..." 
                className="pl-9 bg-card"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search"
              />
            </div>
            <Button variant="outline" className="gap-2" data-testid="button-filters">
              <Funnel className="h-4 w-4" />
              Filters
            </Button>
          </div>
        </div>

        {!hasLinkedInAccount && (
          <div className="flex items-center gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-800">
            <Warning weight="fill" className="h-5 w-5 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-medium">Connect your LinkedIn account for personalized monitoring</p>
              <p className="text-sm opacity-90">
                Currently showing sample posts. Connect LinkedIn in Settings to track real engagement opportunities.
              </p>
            </div>
            <Link href="/settings">
              <Button variant="outline" size="sm" className="gap-2 border-amber-300 hover:bg-amber-100">
                <LinkedinLogo weight="fill" className="h-4 w-4" />
                Connect
              </Button>
            </Link>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-12 space-y-6">
            <div className="flex flex-wrap gap-4 items-center pb-4 border-b">
              <span className="text-sm font-medium text-muted-foreground">Sort by:</span>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[180px] bg-card" data-testid="select-sort">
                  <SelectValue placeholder="Sort Order" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="strategic">Strategic Fit Score</SelectItem>
                  <SelectItem value="recency">Recency</SelectItem>
                  <SelectItem value="comments">Comment Volume</SelectItem>
                </SelectContent>
              </Select>
              
              <div className="h-6 w-px bg-border mx-2" />
              
              <span className="text-sm font-medium text-muted-foreground">DISC Filter:</span>
              <div className="flex gap-2">
                {Object.values(DISC_TYPES).map((disc) => (
                  <Badge 
                    key={disc.type}
                    variant={discFilter === disc.type ? "default" : "outline"}
                    className={cn(
                      "cursor-pointer transition-colors",
                      discFilter === disc.type 
                        ? "bg-primary text-primary-foreground" 
                        : "hover:bg-accent hover:text-accent-foreground"
                    )}
                    onClick={() => setDiscFilter(discFilter === disc.type ? null : disc.type)}
                    data-testid={`badge-disc-${disc.type}`}
                  >
                    {disc.type} - {disc.label}
                  </Badge>
                ))}
              </div>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Spinner className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <MagnifyingGlass className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium">No posts found</h3>
                <p className="text-muted-foreground">
                  {searchQuery || discFilter 
                    ? "Try adjusting your search or filters"
                    : "No monitored posts yet. Connect LinkedIn to start tracking."}
                </p>
              </div>
            ) : (
              <div className="grid gap-6">
                {filteredPosts.map((post) => (
                  <Link key={post.id} href={`/post/${post.id}`}>
                    <Card 
                      className="hover:shadow-lg transition-all duration-300 border-l-4 border-l-transparent hover:border-l-primary cursor-pointer relative overflow-hidden"
                      data-testid={`card-post-${post.id}`}
                    >
                      <div className="absolute top-0 right-0 p-4">
                        <div className={cn(
                          "flex flex-col items-center justify-center w-16 h-16 rounded-full border-4 shadow-sm",
                          post.strategicScore >= 90 ? "bg-green-50 border-green-200 text-green-700" :
                          post.strategicScore >= 80 ? "bg-blue-50 border-blue-200 text-blue-700" :
                          "bg-yellow-50 border-yellow-200 text-yellow-700"
                        )}>
                          <span className="text-xl font-bold font-heading">{post.strategicScore}</span>
                          <span className="text-[10px] font-medium uppercase tracking-wider">Score</span>
                        </div>
                      </div>

                      <CardHeader className="pb-3 pr-24">
                        <div className="flex items-start gap-4">
                          <img 
                            src={post.author.avatar} 
                            alt={post.author.name} 
                            className="w-12 h-12 rounded-full object-cover border border-border" 
                          />
                          <div>
                            <h3 className="font-bold text-lg group-hover:text-primary transition-colors">
                              {post.author.name}
                            </h3>
                            <p className="text-sm text-muted-foreground">{post.author.title}</p>
                            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                              <span>{post.postedAt}</span>
                              {post.author.company && (
                                <>
                                  <span>•</span>
                                  <span>{post.author.company}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      
                      <CardContent className="pb-4">
                        <p className="text-base leading-relaxed line-clamp-2 text-foreground/90">
                          {post.content}
                        </p>
                        
                        <div className="flex flex-wrap gap-2 mt-4">
                          {post.fitTags.map(tag => (
                            <Badge key={tag} variant="secondary" className="bg-secondary/50 text-secondary-foreground font-normal">
                              {tag}
                            </Badge>
                          ))}
                          <Badge variant="outline" className={cn("border-current", 
                            post.discProfile === 'D' ? "text-red-600 bg-red-50" :
                            post.discProfile === 'I' ? "text-yellow-600 bg-yellow-50" :
                            post.discProfile === 'S' ? "text-green-600 bg-green-50" :
                            "text-blue-600 bg-blue-50"
                          )}>
                            High {post.discProfile} Personality
                          </Badge>
                        </div>
                      </CardContent>

                      <CardFooter className="bg-muted/30 py-3 flex justify-between items-center border-t">
                        <div className="flex gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <ThumbsUp className="w-4 h-4" /> {post.stats.likes}
                          </span>
                          <span className="flex items-center gap-1">
                            <ChatCircle className="w-4 h-4" /> {post.stats.comments} Comments
                          </span>
                        </div>
                        
                        <Button size="sm" className="group-hover:translate-x-1 transition-transform gap-2">
                          Analyze & Engage
                          <ArrowSquareOut className="h-4 w-4" />
                        </Button>
                      </CardFooter>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
