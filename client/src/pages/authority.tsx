import { useState } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ShieldCheck, 
  BarChart, 
  PieChart, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Lightbulb, 
  Layers, 
  ArrowRight,
  Search,
  BookOpen,
  Award
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function AuthorityPage() {
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditComplete, setAuditComplete] = useState(false);

  const runAudit = () => {
    setIsAuditing(true);
    setTimeout(() => {
      setIsAuditing(false);
      setAuditComplete(true);
    }, 2000);
  };

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-primary" />
              Authority Lab
            </h1>
            <p className="text-muted-foreground">
              Build EEAT (Experience, Expertise, Authority, Trust) and generate original insights.
            </p>
          </div>
          <Button onClick={runAudit} disabled={isAuditing || auditComplete}>
            {isAuditing ? "Scanning Profile..." : auditComplete ? "Audit Complete" : "Run Authority Audit"}
          </Button>
        </div>

        <Tabs defaultValue="eeat" className="space-y-6">
          <TabsList>
            <TabsTrigger value="eeat" className="gap-2"><ShieldCheck className="w-4 h-4" /> EEAT Scorecard</TabsTrigger>
            <TabsTrigger value="research" className="gap-2"><PieChart className="w-4 h-4" /> Research Generator</TabsTrigger>
            <TabsTrigger value="frameworks" className="gap-2"><Layers className="w-4 h-4" /> Framework Builder</TabsTrigger>
          </TabsList>

          {/* EEAT Scorecard Tab */}
          <TabsContent value="eeat" className="space-y-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              <ScoreCard title="Experience" score={85} icon={BookOpen} color="text-blue-500" />
              <ScoreCard title="Expertise" score={92} icon={Lightbulb} color="text-yellow-500" />
              <ScoreCard title="Authority" score={64} icon={Award} color="text-purple-500" warning />
              <ScoreCard title="Trust" score={88} icon={ShieldCheck} color="text-green-500" />
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Authority Action Plan</CardTitle>
                  <CardDescription>Recommendations to boost your EEAT score based on 2025 standards.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ActionItem 
                    title="Add a 'Featured' Case Study" 
                    desc="Your profile lacks a deep-dive case study with tangible results. Adding one boosts Experience signals."
                    impact="High"
                  />
                  <ActionItem 
                    title="Cite Original Research" 
                    desc="Your last 10 posts contain 0 citations. Google's 2025 algorithm favors content with verifiable data sources."
                    impact="Medium"
                  />
                  <ActionItem 
                    title="Cross-link from Company Page" 
                    desc="Connect your personal profile to the official company page to strengthen Entity Verification."
                    impact="Medium"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Trust Signals</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Profile Consistency</span>
                    <Badge variant="outline" className="text-green-600 bg-green-50 border-green-200">Verified</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">External Backlinks</span>
                    <Badge variant="outline" className="text-yellow-600 bg-yellow-50 border-yellow-200">Low (12)</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Social Proof</span>
                    <Badge variant="outline" className="text-green-600 bg-green-50 border-green-200">Strong</Badge>
                  </div>
                  <div className="mt-4 pt-4 border-t">
                    <p className="text-xs text-muted-foreground mb-2">Overall Trust Score</p>
                    <div className="flex items-end gap-2">
                      <span className="text-3xl font-bold">82</span>
                      <span className="text-sm text-muted-foreground mb-1">/ 100</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Research Generator Tab */}
          <TabsContent value="research" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-8 items-start">
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Original Research Generator</h2>
                  <p className="text-muted-foreground">
                    Don't just share opinions. Create data-backed insights that drive backlinks and authority.
                  </p>
                </div>

                <Card className="border-primary/20 bg-accent/5">
                  <CardHeader>
                    <CardTitle className="text-lg">Start a New Study</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Topic or Hypothesis</label>
                      <div className="flex gap-2">
                        <input 
                          className="flex-1 h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" 
                          placeholder="e.g., The state of AI in Sales 2025..." 
                        />
                        <Button>Generate Plan</Button>
                      </div>
                    </div>
                    
                    <div className="pt-2">
                      <p className="text-xs font-medium text-muted-foreground mb-2">Popular Templates:</p>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="secondary" className="cursor-pointer hover:bg-primary/10">Industry Benchmark</Badge>
                        <Badge variant="secondary" className="cursor-pointer hover:bg-primary/10">Salary Survey</Badge>
                        <Badge variant="secondary" className="cursor-pointer hover:bg-primary/10">Tech Stack Adoption</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-3">
                  <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Your Active Studies</h3>
                  <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                        <BarChart className="w-6 h-6" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-sm">SaaS Pricing Models 2025</h4>
                        <p className="text-xs text-muted-foreground">Data collection in progress • 45 responses</p>
                      </div>
                      <Badge>Active</Badge>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Preview of a Generated Insight */}
              <Card className="overflow-hidden">
                <div className="bg-slate-900 p-8 text-white flex flex-col items-center text-center justify-center min-h-[300px]">
                  <h3 className="text-2xl font-bold mb-6">"What is the #1 Challenge for Sales Leaders in 2025?"</h3>
                  <div className="w-full max-w-xs space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>AI Adoption</span>
                        <span>42%</span>
                      </div>
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 w-[42%]" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Talent Retention</span>
                        <span>28%</span>
                      </div>
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-500 w-[28%]" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Budget Cuts</span>
                        <span>15%</span>
                      </div>
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full bg-pink-500 w-[15%]" />
                      </div>
                    </div>
                  </div>
                  <div className="mt-8 flex items-center gap-2 text-sm text-white/60">
                    <div className="w-6 h-6 rounded bg-primary flex items-center justify-center text-[10px] font-bold">15</div>
                    <span>15signals Original Research • N=1,240</span>
                  </div>
                </div>
                <CardFooter className="bg-muted/50 p-3 flex justify-between items-center text-xs text-muted-foreground">
                  <span>Generated Chart Preview</span>
                  <Button variant="ghost" size="sm" className="h-8">Download Asset</Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>

           {/* Framework Builder Tab */}
           <TabsContent value="frameworks" className="space-y-6">
             <div className="grid md:grid-cols-3 gap-6">
                <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all">
                  <CardContent className="p-6 flex flex-col items-center text-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                      <div className="grid grid-cols-2 gap-1 w-8 h-8">
                        <div className="bg-primary/40 rounded-sm"></div>
                        <div className="bg-primary/20 rounded-sm"></div>
                        <div className="bg-primary/20 rounded-sm"></div>
                        <div className="bg-primary rounded-sm"></div>
                      </div>
                    </div>
                    <div>
                      <h3 className="font-bold">2x2 Matrix</h3>
                      <p className="text-sm text-muted-foreground mt-1">Perfect for mapping competitive landscapes or decision frameworks.</p>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all">
                  <CardContent className="p-6 flex flex-col items-center text-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                      <div className="flex flex-col items-center gap-1">
                         <div className="w-8 h-2 bg-primary rounded-sm"></div>
                         <div className="w-10 h-2 bg-primary/60 rounded-sm"></div>
                         <div className="w-12 h-2 bg-primary/30 rounded-sm"></div>
                      </div>
                    </div>
                    <div>
                      <h3 className="font-bold">The Pyramid</h3>
                      <p className="text-sm text-muted-foreground mt-1">Ideal for explaining hierarchy of needs or foundational strategies.</p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all">
                  <CardContent className="p-6 flex flex-col items-center text-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                      <div className="flex items-center gap-1">
                         <div className="w-3 h-3 rounded-full bg-primary/30"></div>
                         <ArrowRight className="w-4 h-4 text-primary" />
                         <div className="w-3 h-3 rounded-full bg-primary/60"></div>
                         <ArrowRight className="w-4 h-4 text-primary" />
                         <div className="w-3 h-3 rounded-full bg-primary"></div>
                      </div>
                    </div>
                    <div>
                      <h3 className="font-bold">The Flywheel</h3>
                      <p className="text-sm text-muted-foreground mt-1">Show momentum and self-reinforcing loops in your strategy.</p>
                    </div>
                  </CardContent>
                </Card>
             </div>
           </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}

function ScoreCard({ title, score, icon: Icon, color, warning }: any) {
  return (
    <Card>
      <CardContent className="p-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          <div className="flex items-center gap-2">
            <span className="text-3xl font-bold">{score}</span>
            {warning && <AlertCircle className="w-4 h-4 text-yellow-500" />}
          </div>
        </div>
        <div className={cn("w-12 h-12 rounded-full flex items-center justify-center bg-opacity-10", color.replace('text-', 'bg-'))}>
          <Icon className={cn("w-6 h-6", color)} />
        </div>
      </CardContent>
      <div className="h-1 w-full bg-muted overflow-hidden">
        <div className={cn("h-full", color.replace('text-', 'bg-'))} style={{ width: `${score}%` }} />
      </div>
    </Card>
  );
}

function ActionItem({ title, desc, impact }: any) {
  return (
    <div className="flex items-start gap-4 p-4 rounded-lg border bg-card hover:bg-accent/5 transition-colors">
      <div className="mt-1 bg-primary/10 p-2 rounded-full">
        <Lightbulb className="w-4 h-4 text-primary" />
      </div>
      <div className="flex-1">
        <div className="flex justify-between items-start mb-1">
          <h4 className="font-semibold text-sm">{title}</h4>
          <Badge variant={impact === "High" ? "default" : "secondary"} className="text-[10px]">
            {impact} Impact
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}
