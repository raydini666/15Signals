import Layout from "@/components/Layout";
import { TRENDING_TOPICS } from "@/lib/mock-data";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, TrendingUp, Zap, Filter, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function TrendingPage() {
  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary">Trending Intelligence</h1>
            <p className="text-muted-foreground">
              Real-time insights based on your expertise in <span className="font-medium text-foreground">B2B Sales</span> & <span className="font-medium text-foreground">SaaS</span>.
            </p>
          </div>
           <div className="flex gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search trends..." className="pl-9 bg-card" />
            </div>
            <Button variant="outline" className="gap-2">
              <Filter className="h-4 w-4" />
              Filter
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-12 gap-6">
          {/* Main Trending Feed */}
          <div className="md:col-span-8 space-y-6">
             <Card className="bg-primary/5 border-primary/20 mb-8">
              <CardContent className="p-6 flex gap-4 items-start">
                <div className="p-3 bg-primary/10 rounded-xl text-primary mt-1">
                   <Zap className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-lg text-primary mb-2">Weekly Strategic Insight</h4>
                  <p className="text-base text-foreground/80 leading-relaxed">
                    "Privacy-First Attribution" has seen a <strong>82% spike</strong> in engagement among VP Sales this week. 
                    This is a prime opportunity to position your "First-Party Data" framework as the solution.
                  </p>
                  <Button size="sm" className="mt-4">
                    Draft Post on this Topic
                    <ArrowUpRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-4">
              {TRENDING_TOPICS.map((topic, i) => (
                <Card key={topic.id} className="hover:shadow-md transition-shadow cursor-pointer group border-l-4 border-l-transparent hover:border-l-primary">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-2">
                      <div className="space-y-1">
                        <h3 className="font-bold text-xl group-hover:text-primary transition-colors">{topic.name}</h3>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="bg-green-100 text-green-700 hover:bg-green-100 border-none">
                            {topic.growth} Growth
                          </Badge>
                          <span className="text-sm text-muted-foreground">• {topic.relevance} Relevance</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                        <ArrowUpRight className="w-5 h-5" />
                      </Button>
                    </div>
                    <p className="text-muted-foreground mt-2 text-base">
                      {topic.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Sidebar Context */}
          <div className="md:col-span-4 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Your Authority Focus</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="text-sm font-medium text-muted-foreground">Core Topics</div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">B2B Sales</Badge>
                    <Badge variant="secondary">SaaS Growth</Badge>
                    <Badge variant="secondary">RevOps</Badge>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium text-muted-foreground">Target Audience</div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">VP Sales</Badge>
                    <Badge variant="outline">CRO</Badge>
                    <Badge variant="outline">Founders</Badge>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="border-t pt-4">
                 <Button variant="outline" className="w-full">
                  Update Profile
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
