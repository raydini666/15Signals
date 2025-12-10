import { useParams, Link } from "wouter";
import Layout from "@/components/Layout";
import { MOCK_POSTS, MOCK_COMMENTS, DISC_TYPES } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeft, Sparkles, Copy, ExternalLink, Zap, Target, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

export default function AnalysisPage() {
  const { id } = useParams();
  const post = MOCK_POSTS.find(p => p.id === id) || MOCK_POSTS[0];
  const discInfo = DISC_TYPES[post.discProfile];
  const [draft, setDraft] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setDraft(`Hi ${post.author.name.split(' ')[0]}, great point about attribution models failing in the privacy-first era.\n\nWe're seeing the exact same thing. The "time-decay" approach is a band-aid. The real shift needs to be towards first-party data collection and community-led growth signals.\n\nCurious—are you seeing this impact outbound efficiency yet?`);
      setIsGenerating(false);
    }, 1200);
  };

  return (
    <Layout>
      <div className="mb-6">
        <Link href="/monitor">
          <a className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1 mb-2">
            <ArrowLeft className="w-4 h-4" /> Back to Monitor
          </a>
        </Link>
        <h1 className="text-2xl font-heading font-bold flex items-center gap-3">
          Deep Analysis 
          <Badge variant="outline" className="text-base font-normal py-1 px-3 bg-background">
            Score: {post.strategicScore}/100
          </Badge>
        </h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 h-[calc(100vh-200px)]">
        {/* Left Column: Strategic Intelligence (Sticky) */}
        <div className="lg:col-span-3 space-y-6 h-full overflow-y-auto pr-2">
          <Card className="border-l-4 border-l-primary shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm uppercase tracking-wider text-muted-foreground">Strategic Guidance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-lg">DISC Profile</h3>
                  <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-white font-bold", discInfo.color)}>
                    {discInfo.type}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-2">{discInfo.label}</p>
                <div className="bg-muted/50 p-3 rounded-md text-sm">
                  <p className="mb-2 font-medium">Recommended Tone:</p>
                  <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                    <li>Be direct and concise</li>
                    <li>Focus on results/outcomes</li>
                    <li>Avoid fluff or small talk</li>
                  </ul>
                </div>
              </div>
              
              <Separator />

              <div>
                <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                  <Target className="w-4 h-4 text-accent" />
                  Core Pain Point
                </h3>
                <p className="text-sm">
                  Struggling with attribution accuracy due to privacy changes.
                </p>
              </div>

              <Separator />

              <div>
                <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-yellow-500" />
                  Opportunity
                </h3>
                <p className="text-sm">
                  Author is a decision maker (VP) actively seeking validation of their problem.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Middle Column: Content & Context */}
        <div className="lg:col-span-5 space-y-6 flex flex-col h-full">
          <Card className="flex-shrink-0">
            <CardHeader className="pb-3">
              <div className="flex items-start gap-3">
                <img src={post.author.avatar} className="w-10 h-10 rounded-full" alt="" />
                <div>
                  <h3 className="font-bold">{post.author.name}</h3>
                  <p className="text-xs text-muted-foreground">{post.author.title}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-lg leading-relaxed">{post.content}</p>
            </CardContent>
          </Card>

          <Card className="flex-1 flex flex-col min-h-0 border-t-4 border-t-secondary">
            <CardHeader className="pb-2 border-b">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4" />
                Comment Analysis ({MOCK_COMMENTS.length})
              </CardTitle>
              <CardDescription>
                We've ranked comments by prospect fit.
              </CardDescription>
            </CardHeader>
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {MOCK_COMMENTS.map((comment) => (
                  <div key={comment.id} className="p-3 rounded-lg border bg-card hover:bg-muted/30 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <span className="font-semibold text-sm block">{comment.author}</span>
                        <span className="text-xs text-muted-foreground">{comment.title}</span>
                      </div>
                      <Badge variant="outline" className={cn(
                        "text-xs",
                        comment.fitScore > 80 ? "border-green-200 bg-green-50 text-green-700" : "border-border"
                      )}>
                        Fit: {comment.fitScore}
                      </Badge>
                    </div>
                    <p className="text-sm text-foreground/90 mb-2">{comment.content}</p>
                    <Badge variant="secondary" className="text-[10px] h-5">
                      {comment.sentiment}
                    </Badge>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </Card>
        </div>

        {/* Right Column: Action & Drafting */}
        <div className="lg:col-span-4 h-full flex flex-col">
          <Card className="h-full flex flex-col border-t-4 border-t-accent shadow-lg">
            <CardHeader className="bg-accent/5 pb-4">
              <CardTitle className="flex items-center gap-2 text-primary">
                <Sparkles className="w-5 h-5 text-accent" />
                AI Comment Drafter
              </CardTitle>
              <CardDescription>
                Optimized for {discInfo.label} ({discInfo.type}) personality.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 p-4 flex flex-col gap-4">
              <div className="flex-1 relative">
                 <Textarea 
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Draft will appear here..." 
                  className="h-full resize-none text-base font-sans p-4 leading-relaxed bg-background"
                />
                {!draft && !isGenerating && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-muted-foreground text-sm">Ready to generate strategy-aligned comment</span>
                  </div>
                )}
              </div>
              
              <div className="space-y-3">
                <Button 
                  onClick={handleGenerate} 
                  disabled={isGenerating}
                  className="w-full bg-primary hover:bg-primary/90 text-white shadow-md"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating Strategic Draft...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generate DISC-Optimized Draft
                    </>
                  )}
                </Button>
                
                {draft && (
                  <Button 
                    variant="outline" 
                    className="w-full border-primary/20 hover:bg-primary/5 text-primary"
                    onClick={() => {
                      navigator.clipboard.writeText(draft);
                      window.open("https://linkedin.com", "_blank");
                    }}
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    Copy & Go to LinkedIn
                    <ExternalLink className="ml-2 h-3 w-3 opacity-50" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

function Loader2({ className }: { className?: string }) {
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
      className={cn("animate-spin", className)}
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
