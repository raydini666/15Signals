import { useState } from "react";
import { Link } from "wouter";
import Layout from "@/components/Layout";
import { MOCK_POSTS, DISC_TYPES, TRENDING_TOPICS } from "@/lib/mock-data";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, ArrowUpRight, MessageSquare, ThumbsUp, TrendingUp, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export default function MonitorPage() {
  const [filter, setFilter] = useState("all");

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary">Engagement Monitor</h1>
            <p className="text-muted-foreground">
              Prioritized list of high-leverage opportunities based on your authority profile.
            </p>
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search content..." className="pl-9 bg-card" />
            </div>
            <Button variant="outline" className="gap-2">
              <Filter className="h-4 w-4" />
              Filters
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          {/* Main Feed Column */}
          <div className="lg:col-span-12 space-y-6">
            {/* Filter Bar */}
            <div className="flex flex-wrap gap-4 items-center pb-4 border-b">
              <span className="text-sm font-medium text-muted-foreground">Sort by:</span>
              <Select defaultValue="strategic">
                <SelectTrigger className="w-[180px] bg-card">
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
                    variant="outline" 
                    className="cursor-pointer hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    {disc.type} - {disc.label}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Posts Grid */}
            <div className="grid gap-6">
              {MOCK_POSTS.map((post) => (
                <Link key={post.id} href={`/post/${post.id}`}>
                  <a className="block group">
                    <Card className="hover:shadow-lg transition-all duration-300 border-l-4 border-l-transparent hover:border-l-primary cursor-pointer relative overflow-hidden">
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
                          <img src={post.author.avatar} alt={post.author.name} className="w-12 h-12 rounded-full object-cover border border-border" />
                          <div>
                            <h3 className="font-bold text-lg group-hover:text-primary transition-colors">{post.author.name}</h3>
                            <p className="text-sm text-muted-foreground">{post.author.title}</p>
                            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                              <span>{post.postedAt}</span>
                              <span>•</span>
                              <span>{post.author.company}</span>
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
                            <MessageSquare className="w-4 h-4" /> {post.stats.comments} Comments
                          </span>
                        </div>
                        
                        <Button size="sm" className="group-hover:translate-x-1 transition-transform">
                          Analyze & Engage
                          <ArrowUpRight className="ml-2 h-4 w-4" />
                        </Button>
                      </CardFooter>
                    </Card>
                  </a>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
