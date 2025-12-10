import { useState } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Brain, CheckCircle, Lock, PenTool, Sparkles, AlertCircle, ArrowRight, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export default function TrainingPage() {
  const [step, setStep] = useState<'intro' | 'input' | 'completed'>('intro');
  const [posts, setPosts] = useState<string[]>([]);
  const [currentInput, setCurrentInput] = useState("");
  
  const REQUIRED_POSTS = 30;
  const progress = (posts.length / REQUIRED_POSTS) * 100;

  const handleAddPost = () => {
    if (!currentInput.trim()) return;
    setPosts([...posts, currentInput]);
    setCurrentInput("");
    
    if (posts.length + 1 >= REQUIRED_POSTS) {
      setStep('completed');
    }
  };

  const handleBulkFill = () => {
    // Demo helper to skip the grind
    const demoPosts = Array(25).fill("Demo post content for training...");
    setPosts([...posts, ...demoPosts]);
  };

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 max-w-5xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary flex items-center gap-3">
              <Brain className="w-8 h-8" />
              Agent Training
            </h1>
            <p className="text-muted-foreground">
              Train your personal AI agent to write exactly like you.
            </p>
          </div>
          {step === 'input' && (
            <div className="flex items-center gap-3 bg-card border px-4 py-2 rounded-lg shadow-sm">
              <span className="text-sm font-medium">Calibration Status:</span>
              <Progress value={progress} className="w-32 h-2" />
              <span className="text-sm font-bold text-primary">{posts.length}/{REQUIRED_POSTS}</span>
            </div>
          )}
        </div>

        {step === 'intro' && (
          <div className="grid md:grid-cols-2 gap-8 items-center mt-12">
            <div className="space-y-6">
              <Badge variant="outline" className="border-primary text-primary px-3 py-1 text-sm">
                Beta Feature
              </Badge>
              <h2 className="text-4xl font-bold tracking-tight">
                Clone Your <br />
                <span className="text-primary">Digital Voice</span>
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                To generate authentic content, our AI needs to learn your unique style, tone, and vocabulary. 
                This requires a one-time calibration process.
              </p>
              
              <div className="space-y-4">
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary mt-1">
                    1
                  </div>
                  <div>
                    <h4 className="font-bold">Submit 30 Examples</h4>
                    <p className="text-sm text-muted-foreground">Paste your best performing LinkedIn posts, emails, or articles.</p>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary mt-1">
                    2
                  </div>
                  <div>
                    <h4 className="font-bold">AI Analysis</h4>
                    <p className="text-sm text-muted-foreground">We extract your sentence structure, vocabulary, and formatting habits.</p>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary mt-1">
                    3
                  </div>
                  <div>
                    <h4 className="font-bold">Active Twin</h4>
                    <p className="text-sm text-muted-foreground">Your agent becomes available in the Draft & Engage tools.</p>
                  </div>
                </div>
              </div>

              <Button size="lg" onClick={() => setStep('input')} className="w-full md:w-auto mt-4">
                Start Calibration
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-transparent blur-3xl rounded-full opacity-50" />
              <Card className="relative border-2 border-primary/10 shadow-xl bg-background/80 backdrop-blur">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-muted-foreground" />
                    Agent Locked
                  </CardTitle>
                  <CardDescription>Calibration required to unlock</CardDescription>
                </CardHeader>
                <CardContent className="h-[300px] flex flex-col items-center justify-center text-center p-8 space-y-4">
                  <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
                    <UserCircleIcon className="w-10 h-10 text-muted-foreground" />
                  </div>
                  <div className="space-y-2 max-w-[200px]">
                    <div className="h-2 w-full bg-muted rounded animate-pulse" />
                    <div className="h-2 w-3/4 bg-muted rounded animate-pulse mx-auto" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-8">
                    "I don't know how to sound like you yet."
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {step === 'input' && (
          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-6">
              <Card className="border-t-4 border-t-primary">
                <CardHeader>
                  <CardTitle>Input Post #{posts.length + 1}</CardTitle>
                  <CardDescription>
                    Paste the text of a post you've written. The more variety, the better.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Textarea 
                    placeholder="Paste your content here..." 
                    className="min-h-[200px] text-base p-4 resize-none"
                    value={currentInput}
                    onChange={(e) => setCurrentInput(e.target.value)}
                  />
                </CardContent>
                <CardFooter className="flex justify-between border-t bg-muted/20 py-4">
                  <Button variant="ghost" size="sm" onClick={handleBulkFill} className="text-xs text-muted-foreground">
                    (Demo: Auto-fill 25 posts)
                  </Button>
                  <div className="flex gap-3">
                    <span className="text-sm text-muted-foreground self-center">
                      {30 - posts.length} more needed
                    </span>
                    <Button onClick={handleAddPost} disabled={!currentInput.trim()}>
                      <CheckCircle className="mr-2 w-4 h-4" />
                      Submit Entry
                    </Button>
                  </div>
                </CardFooter>
              </Card>

              <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 flex gap-3 text-blue-800">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p className="text-sm">
                  <strong>Tip:</strong> Don't just paste generic updates. Include your "hot takes", personal stories, and technical breakdowns to capture your full range.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <RotateCcw className="w-4 h-4" />
                Recent Entries
              </h3>
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                {posts.length === 0 ? (
                  <div className="text-center py-10 border-2 border-dashed rounded-xl text-muted-foreground">
                    No posts added yet.
                  </div>
                ) : (
                  posts.slice().reverse().map((post, i) => (
                    <Card key={i} className="bg-muted/30">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <Badge variant="outline" className="bg-background">Post #{posts.length - i}</Badge>
                        </div>
                        <p className="text-sm line-clamp-3 text-muted-foreground">
                          {post}
                        </p>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {step === 'completed' && (
          <div className="text-center max-w-2xl mx-auto py-12 space-y-8 animate-in zoom-in-95 duration-500">
            <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <Sparkles className="w-12 h-12" />
            </div>
            
            <div className="space-y-4">
              <h2 className="text-4xl font-bold text-foreground">Training Complete!</h2>
              <p className="text-xl text-muted-foreground">
                Your AI agent has analyzed your 30 posts and built a custom style profile.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4 text-left bg-card border rounded-xl p-6">
              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider font-bold mb-1">Tone</div>
                <div className="font-semibold text-primary">Authoritative & Direct</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider font-bold mb-1">Avg. Length</div>
                <div className="font-semibold text-primary">145 Words</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider font-bold mb-1">Key Topics</div>
                <div className="font-semibold text-primary">Sales, Growth</div>
              </div>
            </div>

            <div className="flex gap-4 justify-center pt-4">
              <Button size="lg" variant="outline" onClick={() => setStep('input')}>
                Add More Data
              </Button>
              <Button size="lg" className="shadow-lg shadow-primary/20">
                Test Agent in Playground
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

function UserCircleIcon({ className }: { className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="10" r="3" />
      <path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" />
    </svg>
  );
}
