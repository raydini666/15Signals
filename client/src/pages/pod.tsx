import Layout from "@/components/Layout";
import { MOCK_POD_MEMBERS, MOCK_POD_POSTS } from "@/lib/mock-data";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, Zap, Award, ArrowUpRight, MessageCircle, Heart, Share2, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

export default function PodPage() {
  const sortedMembers = [...MOCK_POD_MEMBERS].sort((a, b) => b.score - a.score);

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary flex items-center gap-3">
              <Users className="w-8 h-8 text-primary" />
              Engagement Pod
            </h1>
            <p className="text-muted-foreground">
              Boost your reach by engaging with trusted peers in your niche.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-card border rounded-full px-4 py-1.5 shadow-sm">
            <Zap className="w-4 h-4 text-yellow-500 fill-yellow-500" />
            <span className="font-bold text-foreground">Pod Strength: High</span>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          {/* Main Feed */}
          <div className="lg:col-span-8 space-y-6">
            <h2 className="font-bold text-lg flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-primary" />
              Active Support Requests
            </h2>
            
            {MOCK_POD_POSTS.map((post) => {
              const author = MOCK_POD_MEMBERS.find(m => m.id === post.authorId);
              if (!author) return null;
              
              const progress = (post.currentEngagements / post.maxEngagements) * 100;
              
              return (
                <Card key={post.id} className="hover:shadow-md transition-all duration-300 border-l-4 border-l-primary/20 hover:border-l-primary">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-10 h-10 border border-border">
                          <AvatarImage src={author.avatar} />
                          <AvatarFallback>{author.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-bold text-base leading-none">{author.name}</h3>
                          <p className="text-xs text-muted-foreground mt-1">{author.title} @ {author.company}</p>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">{post.postedAt}</span>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="pb-4">
                    <div className="bg-muted/30 p-3 rounded-lg mb-4 text-sm font-medium border border-border/50 flex items-center gap-2 text-primary">
                      <Target className="w-4 h-4" />
                      Goal: {post.engagementGoal}
                    </div>
                    <p className="text-base leading-relaxed text-foreground/90">
                      "{post.content}"
                    </p>
                  </CardContent>

                  <CardFooter className="bg-muted/10 py-3 flex flex-col gap-3 border-t">
                    <div className="w-full space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Pod Support Progress</span>
                        <span>{post.currentEngagements}/{post.maxEngagements} engaged</span>
                      </div>
                      <Progress value={progress} className="h-1.5" />
                    </div>
                    
                    <div className="flex justify-between w-full pt-2">
                      <div className="flex gap-2">
                         <Button size="sm" variant="ghost" className="h-8 px-2 text-muted-foreground hover:text-red-500">
                           <Heart className="w-4 h-4 mr-1" /> Like
                         </Button>
                         <Button size="sm" variant="ghost" className="h-8 px-2 text-muted-foreground hover:text-blue-500">
                           <Share2 className="w-4 h-4 mr-1" /> Repost
                         </Button>
                      </div>
                      <Button size="sm" className="gap-2">
                        Engage & Earn +50 XP
                        <ArrowUpRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              );
            })}
          </div>

          {/* Leaderboard Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            <Card className="sticky top-6 border-t-4 border-t-yellow-400 shadow-md">
              <CardHeader className="bg-yellow-50/50 pb-4">
                <div className="flex items-center gap-2 mb-1">
                  <Crown className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                  <CardTitle className="text-lg">Pod Leaderboard</CardTitle>
                </div>
                <p className="text-sm text-muted-foreground">
                  Top contributors get 2x boost visibility next week.
                </p>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {sortedMembers.map((member, i) => (
                    <div key={member.id} className={cn(
                      "p-4 flex items-center gap-3 transition-colors",
                      member.name === "Alex Rivera" ? "bg-primary/5 border-l-2 border-l-primary" : "hover:bg-muted/30"
                    )}>
                      <div className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                        i === 0 ? "bg-yellow-100 text-yellow-700" :
                        i === 1 ? "bg-gray-100 text-gray-700" :
                        i === 2 ? "bg-orange-100 text-orange-700" :
                        "text-muted-foreground"
                      )}>
                        #{i + 1}
                      </div>
                      
                      <Avatar className="w-8 h-8 border border-border">
                        <AvatarImage src={member.avatar} />
                        <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center">
                          <h4 className="font-semibold text-sm truncate">{member.name}</h4>
                          <span className="font-bold text-sm text-primary">{member.score}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs text-muted-foreground">
                          <span className="truncate max-w-[120px]">{member.company}</span>
                          <span className="flex items-center gap-1">
                             <Flame className="w-3 h-3 text-orange-500" /> {member.streak}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
              <CardFooter className="bg-muted/10 p-3 border-t">
                <Button variant="outline" size="sm" className="w-full text-xs">
                  View Full Rankings
                </Button>
              </CardFooter>
            </Card>

            <Card className="bg-gradient-to-br from-primary to-primary/90 text-primary-foreground">
              <CardContent className="p-6">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center mb-4 backdrop-blur-sm">
                  <Award className="w-6 h-6 text-yellow-300" />
                </div>
                <h3 className="font-bold text-lg mb-2">Weekly Challenge</h3>
                <p className="text-sm text-primary-foreground/90 mb-4">
                  Engage with 5 posts today to unlock the "Super Pod" badge and 200 bonus XP.
                </p>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-medium opacity-90">
                    <span>Daily Progress</span>
                    <span>1/5</span>
                  </div>
                  <Progress value={20} className="h-2 bg-black/20 [&>div]:bg-yellow-400" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function Target({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
  );
}

function Flame({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.1.2-2.2.5-3.3.3-1.1.8-2.1 1.5-3.04a2.98 2.98 0 0 0-.5 1.84Z"/></svg>
  );
}
