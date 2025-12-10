import { useState } from "react";
import Layout from "@/components/Layout";
import { MOCK_ENGAGE_POSTS } from "@/lib/mock-data";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Filter, MessageSquare, ThumbsUp, ArrowUpRight, ExternalLink, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function EngagePage() {
  const [activeTab, setActiveTab] = useState("all");

  const filteredPosts = activeTab === "all" 
    ? MOCK_ENGAGE_POSTS 
    : MOCK_ENGAGE_POSTS.filter(post => post.platform.toLowerCase() === activeTab);

  const getPlatformColor = (platform: string) => {
    switch(platform) {
      case 'Reddit': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'LinkedIn': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Quora': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPlatformIcon = (platform: string) => {
    // In a real app we'd import specific icons, using generic ones for now or text
    return platform.charAt(0);
  };

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary">Cross-Platform Engage</h1>
            <p className="text-muted-foreground">
              Build expertise by contributing to high-value discussions on Reddit, Quora, and LinkedIn.
            </p>
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search discussions..." className="pl-9 bg-card" />
            </div>
            <Button variant="outline" className="gap-2">
              <Filter className="h-4 w-4" />
              Topic
            </Button>
          </div>
        </div>

        <Tabs defaultValue="all" onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-muted/50 p-1">
            <TabsTrigger value="all">All Platforms</TabsTrigger>
            <TabsTrigger value="linkedin">LinkedIn</TabsTrigger>
            <TabsTrigger value="reddit">Reddit</TabsTrigger>
            <TabsTrigger value="quora">Quora</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="space-y-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPosts.map((post) => (
                <Card key={post.id} className="hover:shadow-lg transition-all duration-300 border-t-4 border-t-transparent hover:border-t-primary cursor-pointer group flex flex-col h-full">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start mb-2">
                      <Badge variant="outline" className={cn("font-semibold border", getPlatformColor(post.platform))}>
                        {post.platform}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{post.postedAt}</span>
                    </div>
                    {post.title && (
                      <h3 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors mb-1">
                        {post.title}
                      </h3>
                    )}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{post.author}</span>
                      <span>•</span>
                      <span>{post.topic}</span>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="pb-4 flex-1">
                    <p className="text-sm leading-relaxed text-muted-foreground line-clamp-4">
                      {post.content}
                    </p>
                  </CardContent>

                  <CardFooter className="bg-muted/30 py-3 flex justify-between items-center border-t mt-auto">
                    <div className="flex gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        {post.platform === 'Reddit' || post.platform === 'Quora' ? (
                          <ArrowUpRight className="w-3 h-3" /> 
                        ) : (
                          <ThumbsUp className="w-3 h-3" />
                        )} 
                        {post.engagement.upvotes || post.engagement.likes || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" /> {post.engagement.comments}
                      </span>
                    </div>
                    
                    <Button size="sm" variant="ghost" className="hover:text-primary hover:bg-primary/10 h-8 px-2">
                      Draft Reply
                      <MessageCircle className="ml-2 h-3 w-3" />
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
