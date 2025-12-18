import { useState } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { Trophy, Star, Zap, TrendingUp, Target, Award, Crown, Flame, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

const CHART_DATA = [
  { name: 'Mon', score: 400 },
  { name: 'Tue', score: 520 },
  { name: 'Wed', score: 480 },
  { name: 'Thu', score: 650 },
  { name: 'Fri', score: 780 },
  { name: 'Sat', score: 720 },
  { name: 'Sun', score: 850 },
];

const ACHIEVEMENTS = [
  { id: 1, name: "Consistent Creator", desc: "Post for 7 days in a row", icon: Flame, color: "text-orange-500", bg: "bg-orange-100", progress: 100, completed: true },
  { id: 2, name: "Viral Spark", desc: "Get 100+ likes on a post", icon: Zap, color: "text-yellow-500", bg: "bg-yellow-100", progress: 100, completed: true },
  { id: 3, name: "Authority Builder", desc: "Reach Level 10", icon: Crown, color: "text-purple-500", bg: "bg-purple-100", progress: 45, completed: false },
  { id: 4, name: "Networker", desc: "Reply to 50 comments", icon: MessageCircle, color: "text-blue-500", bg: "bg-blue-100", progress: 72, completed: false },
];

function MessageCircle({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>
  );
}

export default function PerformancePage() {
  const [timeRange, setTimeRange] = useState("week");

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary flex items-center gap-3">
              <Trophy className="w-8 h-8 text-yellow-500" />
              Performance & Rewards
            </h1>
            <p className="text-muted-foreground">
              Track your authority growth and unlock achievements.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-card border rounded-full px-4 py-1.5 shadow-sm">
            <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
            <span className="font-bold text-foreground">12 Day Streak</span>
          </div>
        </div>

        {/* Hero Level Section */}
        <div className="grid md:grid-cols-12 gap-6">
          <div className="md:col-span-8">
            <Card className="bg-gradient-to-br from-primary to-primary/90 text-primary-foreground border-none overflow-hidden relative">
              <div className="absolute top-0 right-0 p-32 bg-white/5 rounded-full blur-3xl -mr-16 -mt-16" />
              <CardContent className="p-8 relative z-10">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <Badge variant="outline" className="border-primary-foreground/30 text-primary-foreground mb-2">Level 4</Badge>
                    <h2 className="text-4xl font-bold mb-1">Rising Authority</h2>
                    <p className="text-primary-foreground/80">You're in the top 15% of creators in B2B Sales.</p>
                  </div>
                  <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/20">
                    <Crown className="w-8 h-8 text-yellow-400" />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span>XP Progress</span>
                    <span>2,450 / 5,000 XP</span>
                  </div>
                  <Progress value={49} className="h-3 bg-primary-foreground/20 [&>div]:bg-yellow-400" />
                  <p className="text-xs text-primary-foreground/60 mt-2">
                    Next Reward: "Thought Leader" Badge + Advanced Analytics
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="md:col-span-4 grid grid-rows-2 gap-6">
            <Card className="flex flex-col justify-center">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium mb-1">Total Authority Score</p>
                  <div className="text-3xl font-bold">842</div>
                  <div className="flex items-center text-green-600 text-xs font-medium mt-1">
                    <TrendingUp className="w-3 h-3 mr-1" /> +12% this week
                  </div>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600">
                  <Target className="w-6 h-6" />
                </div>
              </CardContent>
            </Card>
            <Card className="flex flex-col justify-center">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium mb-1">Leads Generated</p>
                  <div className="text-3xl font-bold">28</div>
                  <div className="flex items-center text-green-600 text-xs font-medium mt-1">
                    <TrendingUp className="w-3 h-3 mr-1" /> +5 this week
                  </div>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                  <ArrowUpRight className="w-6 h-6" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Chart */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle>Authority Velocity</CardTitle>
                  <CardDescription>Your growth momentum over time</CardDescription>
                </div>
                <Tabs defaultValue="week" className="w-[200px]" onValueChange={setTimeRange}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="week" className="font-bold text-red-600">Week</TabsTrigger>
                    <TabsTrigger value="month" className="font-bold text-red-600">Month</TabsTrigger>
                  </TabsList>
                </Tabs>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={CHART_DATA}>
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="name" 
                        stroke="hsl(var(--muted-foreground))" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false} 
                      />
                      <YAxis 
                        stroke="hsl(var(--muted-foreground))" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false} 
                        tickFormatter={(value) => `${value}`} 
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          borderColor: 'hsl(var(--border))', 
                          borderRadius: '8px',
                          boxShadow: 'var(--shadow-md)'
                        }} 
                      />
                      <Area 
                        type="monotone" 
                        dataKey="score" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={3}
                        fillOpacity={1} 
                        fill="url(#colorScore)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Top Performing Topic</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <div className="text-4xl font-bold text-primary">AI Sales</div>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Posts about AI generate <strong>2.4x</strong> more engagement than your average.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Optimal Posting Time</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <div className="text-4xl font-bold text-primary">Tue, 9AM</div>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Your audience is most active on Tuesday mornings EST.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Achievements Sidebar */}
          <div className="space-y-6">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-yellow-500" />
                  Achievements
                </CardTitle>
                <CardDescription>Badges earned this month</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {ACHIEVEMENTS.map((achievement) => (
                  <div key={achievement.id} className="group">
                    <div className="flex items-start gap-4 mb-2">
                      <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0", achievement.completed ? achievement.bg : "bg-muted")}>
                        <achievement.icon className={cn("w-5 h-5", achievement.completed ? achievement.color : "text-muted-foreground")} />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-1">
                          <h4 className={cn("font-semibold text-sm", !achievement.completed && "text-muted-foreground")}>{achievement.name}</h4>
                          {achievement.completed && <Badge variant="secondary" className="text-[10px] h-5">Earned</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">{achievement.desc}</p>
                        {!achievement.completed && (
                          <div className="space-y-1">
                            <Progress value={achievement.progress} className="h-1.5" />
                            <p className="text-[10px] text-right text-muted-foreground">{achievement.progress}%</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                
                <Button variant="outline" className="w-full mt-4">View All Badges</Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
