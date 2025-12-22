import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Robot, 
  Sparkle, 
  Brain, 
  Lightbulb, 
  MagnifyingGlass,
  ArrowRight,
  CircleNotch,
  CheckCircle,
  Warning,
  Link as LinkIcon,
  Article,
  Lightning,
  Plus,
  X,
  Newspaper,
  TrendUp,
  Clock
} from "@phosphor-icons/react";
import { apiRequest } from "@/lib/queryClient";

interface ResearchBriefing {
  id: number;
  topics: string[];
  title: string;
  summary: string;
  keyInsights: Array<{
    insight: string;
    importance: "high" | "medium" | "low";
    actionable: boolean;
  }>;
  sources: Array<{
    title: string;
    url: string;
    snippet: string;
    source: string;
  }>;
  contentIdeas: string[];
  searchIterations: number;
  qualityScore: number;
  status: string;
  createdAt: string;
}

const DEMO_USER_ID = 1;

export default function SidekickPage() {
  const queryClient = useQueryClient();
  const [topics, setTopics] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [activeTab, setActiveTab] = useState("research");

  const { data: briefings, isLoading: loadingBriefings } = useQuery<ResearchBriefing[]>({
    queryKey: ["/api/research/briefings", DEMO_USER_ID],
    queryFn: async () => {
      const response = await fetch(`/api/research/briefings/${DEMO_USER_ID}`);
      if (!response.ok) throw new Error("Failed to load briefings");
      return response.json();
    },
  });

  const runResearchMutation = useMutation({
    mutationFn: async (researchTopics: string[]) => {
      const response = await apiRequest("POST", `/api/research/run/${DEMO_USER_ID}`, {
        topics: researchTopics,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/research/briefings", DEMO_USER_ID] });
      setTopics([]);
    },
  });

  const addTopic = () => {
    const trimmed = inputValue.trim();
    if (trimmed && !topics.includes(trimmed)) {
      setTopics([...topics, trimmed]);
      setInputValue("");
    }
  };

  const removeTopic = (topic: string) => {
    setTopics(topics.filter(t => t !== topic));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTopic();
    }
  };

  const startResearch = () => {
    if (topics.length > 0) {
      runResearchMutation.mutate(topics);
    }
  };

  const getImportanceBadgeColor = (importance: string) => {
    switch (importance) {
      case "high": return "bg-rose-100 text-rose-700 border-rose-200";
      case "medium": return "bg-amber-100 text-amber-700 border-amber-200";
      case "low": return "bg-slate-100 text-slate-600 border-slate-200";
      default: return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  const getSourceIcon = (source: string) => {
    switch (source) {
      case "newsapi": return <Newspaper className="h-4 w-4" />;
      case "jina": return <MagnifyingGlass className="h-4 w-4" />;
      default: return <LinkIcon className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center">
            <Robot className="h-6 w-6 text-rose-500" weight="fill" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900" data-testid="page-title">
              The Sidekick
            </h1>
            <p className="text-slate-500 text-sm">AI-powered deep research for thought leadership</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-100 p-1 rounded-lg">
            <TabsTrigger 
              value="research" 
              className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-4"
            >
              <MagnifyingGlass className="h-4 w-4 mr-2" />
              New Research
            </TabsTrigger>
            <TabsTrigger 
              value="briefings"
              className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md px-4"
            >
              <Article className="h-4 w-4 mr-2" />
              Past Briefings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="research" className="space-y-6">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Brain className="h-5 w-5 text-rose-500" />
                  Start Deep Research
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 mb-2 block">
                    What topics do you want to research?
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="e.g., AI in marketing, SEO trends 2025, B2B sales strategies..."
                      className="flex-1"
                      data-testid="input-topic"
                    />
                    <Button 
                      onClick={addTopic} 
                      variant="outline"
                      data-testid="button-add-topic"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {topics.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {topics.map((topic) => (
                      <Badge
                        key={topic}
                        variant="secondary"
                        className="bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1.5 text-sm gap-2"
                      >
                        {topic}
                        <button 
                          onClick={() => removeTopic(topic)}
                          className="hover:bg-rose-100 rounded-full p-0.5"
                          data-testid={`button-remove-topic-${topic}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
                  <h4 className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                    <Sparkle className="h-4 w-4 text-amber-500" weight="fill" />
                    How it works
                  </h4>
                  <ul className="text-sm text-slate-600 space-y-1.5">
                    <li className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-medium">1</div>
                      Search multiple sources (web, news, articles)
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-medium">2</div>
                      Summarize and identify key insights
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-medium">3</div>
                      Reflect on gaps and refine search
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-medium">4</div>
                      Generate comprehensive briefing with content ideas
                    </li>
                  </ul>
                </div>

                <Button
                  onClick={startResearch}
                  disabled={topics.length === 0 || runResearchMutation.isPending}
                  className="w-full bg-rose-500 hover:bg-rose-600 text-white"
                  data-testid="button-start-research"
                >
                  {runResearchMutation.isPending ? (
                    <>
                      <CircleNotch className="h-4 w-4 mr-2 animate-spin" />
                      Researching... This may take a minute
                    </>
                  ) : (
                    <>
                      <Lightning className="h-4 w-4 mr-2" weight="fill" />
                      Start Deep Research
                    </>
                  )}
                </Button>

                {runResearchMutation.isError && (
                  <div className="flex items-center gap-2 text-rose-600 bg-rose-50 p-3 rounded-lg text-sm">
                    <Warning className="h-4 w-4" />
                    Research failed. Please try again.
                  </div>
                )}

                {runResearchMutation.isSuccess && (
                  <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 p-3 rounded-lg text-sm">
                    <CheckCircle className="h-4 w-4" weight="fill" />
                    Research complete! Check the Past Briefings tab.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="briefings" className="space-y-4">
            {loadingBriefings ? (
              <div className="flex items-center justify-center py-12">
                <CircleNotch className="h-8 w-8 animate-spin text-slate-400" />
              </div>
            ) : briefings && briefings.length > 0 ? (
              briefings.map((briefing) => (
                <Card key={briefing.id} className="border-slate-200 shadow-sm overflow-hidden">
                  <CardHeader className="pb-3 bg-gradient-to-r from-rose-50 to-white">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg font-semibold text-slate-900">
                          {briefing.title}
                        </CardTitle>
                        <div className="flex items-center gap-3 mt-2 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {formatDate(briefing.createdAt)}
                          </span>
                          <span className="flex items-center gap-1">
                            <TrendUp className="h-4 w-4" />
                            Quality: {briefing.qualityScore}/10
                          </span>
                          <span className="flex items-center gap-1">
                            <MagnifyingGlass className="h-4 w-4" />
                            {briefing.searchIterations} iterations
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        {briefing.topics.map((topic) => (
                          <Badge key={topic} variant="outline" className="bg-white text-xs">
                            {topic}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-slate-700 mb-2">Summary</h4>
                      <p className="text-sm text-slate-600 leading-relaxed">{briefing.summary}</p>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                        <Lightbulb className="h-4 w-4 text-amber-500" weight="fill" />
                        Key Insights
                      </h4>
                      <div className="space-y-2">
                        {briefing.keyInsights.slice(0, 5).map((insight, idx) => (
                          <div 
                            key={idx} 
                            className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg"
                          >
                            <Badge 
                              variant="outline" 
                              className={`${getImportanceBadgeColor(insight.importance)} text-xs shrink-0`}
                            >
                              {insight.importance}
                            </Badge>
                            <p className="text-sm text-slate-700">{insight.insight}</p>
                            {insight.actionable && (
                              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs shrink-0">
                                Actionable
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                        <Article className="h-4 w-4 text-rose-500" />
                        LinkedIn Post Ideas
                      </h4>
                      <div className="grid gap-2">
                        {briefing.contentIdeas.slice(0, 5).map((idea, idx) => (
                          <div 
                            key={idx}
                            className="flex items-start gap-2 p-3 bg-rose-50/50 border border-rose-100 rounded-lg"
                          >
                            <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-medium shrink-0">
                              {idx + 1}
                            </div>
                            <p className="text-sm text-slate-700">{idea}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                        <LinkIcon className="h-4 w-4 text-blue-500" />
                        Sources ({briefing.sources.length})
                      </h4>
                      <ScrollArea className="h-[200px]">
                        <div className="space-y-2 pr-4">
                          {briefing.sources.map((source, idx) => (
                            <a
                              key={idx}
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block p-3 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                              <div className="flex items-center gap-2 mb-1">
                                {getSourceIcon(source.source)}
                                <span className="text-sm font-medium text-slate-900 line-clamp-1">
                                  {source.title}
                                </span>
                                <Badge variant="outline" className="text-xs ml-auto shrink-0">
                                  {source.source}
                                </Badge>
                              </div>
                              <p className="text-xs text-slate-500 line-clamp-2">{source.snippet}</p>
                            </a>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                  <Article className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-2">No briefings yet</h3>
                <p className="text-slate-500 mb-4">
                  Start your first deep research to generate AI-powered briefings
                </p>
                <Button 
                  variant="outline" 
                  onClick={() => setActiveTab("research")}
                  data-testid="button-start-first-research"
                >
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Start Research
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
