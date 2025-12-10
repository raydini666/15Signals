import { useState } from "react";
import { useLocation } from "wouter";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { ArrowRight, Sparkles, Target, Loader2 } from "lucide-react";

export default function SetupPage() {
  const [, setLocation] = useLocation();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [topics, setTopics] = useState<string[]>([]);

  const handleAnalyze = () => {
    setIsAnalyzing(true);
    // Simulate API call
    setTimeout(() => {
      setTopics(["#B2BSales", "#RevenueOps", "#SaaSGrowth", "#GTMStrategy", "#Leadership"]);
      setIsAnalyzing(false);
    }, 1500);
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="space-y-2">
          <h1 className="text-4xl font-heading font-bold text-primary">Define Your Authority</h1>
          <p className="text-xl text-muted-foreground max-w-2xl">
            Configure your expertise profile to train the AI on what high-leverage opportunities look like for you.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <Card className="border-t-4 border-t-primary shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">1</span>
                  Your Expertise Source
                </CardTitle>
                <CardDescription>
                  Paste your bio or links to your best content. We'll extract your core authority topics.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="bio">Professional Bio / Content</Label>
                  <Textarea 
                    id="bio" 
                    placeholder="I am a B2B Sales Consultant helping SaaS founders scale from $1M to $10M ARR..." 
                    className="min-h-[150px] font-sans text-base"
                  />
                </div>
                <Button 
                  onClick={handleAnalyze} 
                  disabled={isAnalyzing}
                  className="w-full"
                  variant="secondary"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Extracting Signals...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4 text-accent" />
                      Analyze & Extract Topics
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card className="border-t-4 border-t-accent shadow-sm hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-accent text-sm font-bold">2</span>
                  Target ICP Definition
                </CardTitle>
                <CardDescription>
                  Who are you trying to influence?
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="titles">Target Job Titles</Label>
                  <Input id="titles" placeholder="e.g. VP Sales, CRO, Founder" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="industries">Target Industries</Label>
                  <Input id="industries" placeholder="e.g. SaaS, Fintech, MarTech" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="keywords">Exclude Keywords (Noise Filter)</Label>
                  <Input id="keywords" placeholder="e.g. Entry Level, Internship, Recruiter" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="h-full border-none shadow-none bg-transparent">
              <CardHeader>
                <CardTitle className="text-2xl">Authority Signal Preview</CardTitle>
                <CardDescription>
                  Based on your inputs, here is how the system sees your expertise.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {topics.length > 0 ? (
                  <div className="space-y-6 animate-in zoom-in-95 duration-500">
                    <div className="p-6 rounded-xl bg-card border shadow-sm">
                      <h3 className="font-semibold mb-4 text-sm uppercase tracking-wider text-muted-foreground">Core Authority Pillars</h3>
                      <div className="flex flex-wrap gap-2">
                        {topics.map((topic) => (
                          <Badge 
                            key={topic} 
                            variant="secondary" 
                            className="text-lg px-4 py-2 bg-primary/5 text-primary hover:bg-primary/10 transition-colors cursor-default"
                          >
                            {topic}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="p-6 rounded-xl bg-accent/5 border border-accent/20">
                      <div className="flex items-start gap-4">
                        <div className="p-2 rounded bg-accent/20 text-accent">
                          <Target className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg text-primary">Ready to Monitor</h3>
                          <p className="text-muted-foreground mt-1">
                            We've calibrated the scoring engine to your profile.
                          </p>
                        </div>
                      </div>
                    </div>

                    <Button 
                      size="lg" 
                      className="w-full text-lg h-14 shadow-lg shadow-primary/20"
                      onClick={() => setLocation("/monitor")}
                    >
                      Activate Monitoring
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </div>
                ) : (
                  <div className="h-[400px] flex flex-col items-center justify-center border-2 border-dashed rounded-xl text-muted-foreground bg-muted/30">
                    <Sparkles className="w-12 h-12 mb-4 opacity-20" />
                    <p>Enter your details to generate your authority profile</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
