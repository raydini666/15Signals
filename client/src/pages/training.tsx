import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { 
  Brain, 
  Sparkles, 
  Tag, 
  Users, 
  FileText, 
  Plus, 
  Trash2, 
  Check, 
  X,
  Target,
  ThumbsUp,
  ThumbsDown,
  Loader2,
  BookOpen,
  UserCheck,
  MessageSquare
} from "lucide-react";
import { 
  sidekickApi, 
  SidekickTopic, 
  SidekickProfileCriteria, 
  SidekickProfileExample, 
  SidekickPostExample 
} from "@/lib/api";
import { cn } from "@/lib/utils";

const DEMO_USER_ID = 1;

export default function TrainingPage() {
  const queryClient = useQueryClient();
  
  const { data: topics = [], isLoading: topicsLoading } = useQuery({
    queryKey: ['sidekick-topics', DEMO_USER_ID],
    queryFn: () => sidekickApi.topics.list(DEMO_USER_ID),
  });

  const { data: profileCriteria = [], isLoading: criteriaLoading } = useQuery({
    queryKey: ['sidekick-profile-criteria', DEMO_USER_ID],
    queryFn: () => sidekickApi.profileCriteria.list(DEMO_USER_ID),
  });

  const { data: profileExamples = [], isLoading: profileExamplesLoading } = useQuery({
    queryKey: ['sidekick-profile-examples', DEMO_USER_ID],
    queryFn: () => sidekickApi.profileExamples.list(DEMO_USER_ID),
  });

  const { data: postExamples = [], isLoading: postExamplesLoading } = useQuery({
    queryKey: ['sidekick-post-examples', DEMO_USER_ID],
    queryFn: () => sidekickApi.postExamples.list(DEMO_USER_ID),
  });

  const trainingScore = Math.min(100, 
    (topics.length * 10) + 
    (profileCriteria.length * 15) + 
    (profileExamples.length * 5) + 
    (postExamples.length * 5)
  );

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500 max-w-6xl mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-heading font-bold text-primary flex items-center gap-3" data-testid="page-title">
              <Brain className="w-8 h-8" />
              AI Sidekick Training
            </h1>
            <p className="text-muted-foreground">
              Teach your AI sidekick what topics and people matter for your thought leadership.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-card border px-4 py-2 rounded-lg shadow-sm">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">Training Score:</span>
            <div className="flex items-center gap-2">
              <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: `${trainingScore}%` }}
                />
              </div>
              <span className="text-sm font-bold text-primary" data-testid="training-score">{trainingScore}%</span>
            </div>
          </div>
        </div>

        <Tabs defaultValue="topics" className="space-y-6">
          <TabsList className="grid grid-cols-4 w-full max-w-xl">
            <TabsTrigger value="topics" className="flex items-center gap-2 font-bold text-red-600" data-testid="tab-topics">
              <Tag className="w-4 h-4" />
              <span className="hidden sm:inline">Topics</span>
            </TabsTrigger>
            <TabsTrigger value="profiles" className="flex items-center gap-2 font-bold text-red-600" data-testid="tab-profiles">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">People</span>
            </TabsTrigger>
            <TabsTrigger value="profile-examples" className="flex items-center gap-2 font-bold text-red-600" data-testid="tab-profile-examples">
              <UserCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Examples</span>
            </TabsTrigger>
            <TabsTrigger value="content" className="flex items-center gap-2 font-bold text-red-600" data-testid="tab-content">
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Content</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="topics" className="space-y-6">
            <TopicsSection 
              topics={topics} 
              isLoading={topicsLoading} 
              queryClient={queryClient} 
            />
          </TabsContent>

          <TabsContent value="profiles" className="space-y-6">
            <ProfileCriteriaSection 
              criteria={profileCriteria} 
              isLoading={criteriaLoading} 
              queryClient={queryClient} 
            />
          </TabsContent>

          <TabsContent value="profile-examples" className="space-y-6">
            <ProfileExamplesSection 
              examples={profileExamples} 
              isLoading={profileExamplesLoading} 
              queryClient={queryClient} 
            />
          </TabsContent>

          <TabsContent value="content" className="space-y-6">
            <PostExamplesSection 
              examples={postExamples} 
              isLoading={postExamplesLoading} 
              queryClient={queryClient} 
            />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}

function TopicsSection({ 
  topics, 
  isLoading, 
  queryClient 
}: { 
  topics: SidekickTopic[]; 
  isLoading: boolean; 
  queryClient: any;
}) {
  const [newTopic, setNewTopic] = useState({ name: '', keywords: '', description: '' });
  const [isAdding, setIsAdding] = useState(false);

  const createMutation = useMutation({
    mutationFn: (data: { userId: number; name: string; keywords: string[]; description?: string }) => 
      sidekickApi.topics.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sidekick-topics'] });
      setNewTopic({ name: '', keywords: '', description: '' });
      setIsAdding(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sidekickApi.topics.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sidekick-topics'] }),
  });

  const handleCreate = () => {
    if (!newTopic.name.trim()) return;
    createMutation.mutate({
      userId: DEMO_USER_ID,
      name: newTopic.name,
      keywords: newTopic.keywords.split(',').map(k => k.trim()).filter(Boolean),
      description: newTopic.description || undefined,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">Topics You Care About</h2>
          <p className="text-muted-foreground text-sm">
            Define the topics and themes that matter for your thought leadership.
          </p>
        </div>
        <Button onClick={() => setIsAdding(true)} disabled={isAdding} data-testid="button-add-topic">
          <Plus className="w-4 h-4 mr-2" />
          Add Topic
        </Button>
      </div>

      {isAdding && (
        <Card className="border-primary/50 border-2">
          <CardHeader>
            <CardTitle className="text-lg">New Topic</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Topic Name</Label>
              <Input 
                placeholder="e.g., AI in Business, Startup Growth, Leadership" 
                value={newTopic.name}
                onChange={(e) => setNewTopic(prev => ({ ...prev, name: e.target.value }))}
                data-testid="input-topic-name"
              />
            </div>
            <div className="space-y-2">
              <Label>Keywords (comma separated)</Label>
              <Input 
                placeholder="e.g., artificial intelligence, machine learning, automation" 
                value={newTopic.keywords}
                onChange={(e) => setNewTopic(prev => ({ ...prev, keywords: e.target.value }))}
                data-testid="input-topic-keywords"
              />
            </div>
            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Textarea 
                placeholder="Why this topic matters for your authority..." 
                value={newTopic.description}
                onChange={(e) => setNewTopic(prev => ({ ...prev, description: e.target.value }))}
                data-testid="input-topic-description"
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIsAdding(false)} data-testid="button-cancel-topic">
              Cancel
            </Button>
            <Button 
              onClick={handleCreate} 
              disabled={!newTopic.name.trim() || createMutation.isPending}
              data-testid="button-save-topic"
            >
              {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
              Save Topic
            </Button>
          </CardFooter>
        </Card>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : topics.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Tag className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Topics Yet</h3>
            <p className="text-muted-foreground text-sm max-w-sm">
              Add topics that you want your AI sidekick to prioritize when finding engagement opportunities.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {topics.map((topic) => (
            <Card key={topic.id} className={cn(!topic.isActive && "opacity-60")} data-testid={`topic-card-${topic.id}`}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{topic.name}</CardTitle>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => deleteMutation.mutate(topic.id)}
                    data-testid={`button-delete-topic-${topic.id}`}
                  >
                    <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
                {topic.description && (
                  <CardDescription>{topic.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1">
                  {topic.keywords.map((kw, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">{kw}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfileCriteriaSection({ 
  criteria, 
  isLoading, 
  queryClient 
}: { 
  criteria: SidekickProfileCriteria[]; 
  isLoading: boolean; 
  queryClient: any;
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [newCriteria, setNewCriteria] = useState({
    name: '',
    titleKeywords: '',
    industryKeywords: '',
    headlineKeywords: '',
    excludeKeywords: '',
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => sidekickApi.profileCriteria.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sidekick-profile-criteria'] });
      setNewCriteria({ name: '', titleKeywords: '', industryKeywords: '', headlineKeywords: '', excludeKeywords: '' });
      setIsAdding(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sidekickApi.profileCriteria.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sidekick-profile-criteria'] }),
  });

  const handleCreate = () => {
    if (!newCriteria.name.trim()) return;
    createMutation.mutate({
      userId: DEMO_USER_ID,
      name: newCriteria.name,
      titleKeywords: newCriteria.titleKeywords.split(',').map(k => k.trim()).filter(Boolean),
      industryKeywords: newCriteria.industryKeywords.split(',').map(k => k.trim()).filter(Boolean),
      headlineKeywords: newCriteria.headlineKeywords.split(',').map(k => k.trim()).filter(Boolean),
      excludeKeywords: newCriteria.excludeKeywords.split(',').map(k => k.trim()).filter(Boolean),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">Ideal Audience Profiles</h2>
          <p className="text-muted-foreground text-sm">
            Define what makes someone a good fit for your thought leadership audience.
          </p>
        </div>
        <Button onClick={() => setIsAdding(true)} disabled={isAdding} data-testid="button-add-criteria">
          <Plus className="w-4 h-4 mr-2" />
          Add Criteria
        </Button>
      </div>

      {isAdding && (
        <Card className="border-primary/50 border-2">
          <CardHeader>
            <CardTitle className="text-lg">New Profile Criteria</CardTitle>
            <CardDescription>
              Define keywords to match against LinkedIn profiles in your network.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Criteria Name</Label>
              <Input 
                placeholder="e.g., Startup Founders, Marketing Leaders" 
                value={newCriteria.name}
                onChange={(e) => setNewCriteria(prev => ({ ...prev, name: e.target.value }))}
                data-testid="input-criteria-name"
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Job Title Keywords</Label>
                <Input 
                  placeholder="CEO, Founder, CTO, VP" 
                  value={newCriteria.titleKeywords}
                  onChange={(e) => setNewCriteria(prev => ({ ...prev, titleKeywords: e.target.value }))}
                  data-testid="input-criteria-titles"
                />
              </div>
              <div className="space-y-2">
                <Label>Industry Keywords</Label>
                <Input 
                  placeholder="SaaS, B2B, Tech, Software" 
                  value={newCriteria.industryKeywords}
                  onChange={(e) => setNewCriteria(prev => ({ ...prev, industryKeywords: e.target.value }))}
                  data-testid="input-criteria-industries"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Headline Keywords</Label>
              <Input 
                placeholder="startup, growth, scale, revenue" 
                value={newCriteria.headlineKeywords}
                onChange={(e) => setNewCriteria(prev => ({ ...prev, headlineKeywords: e.target.value }))}
                data-testid="input-criteria-headlines"
              />
            </div>
            <div className="space-y-2">
              <Label>Exclude Keywords (optional)</Label>
              <Input 
                placeholder="student, intern, looking for" 
                value={newCriteria.excludeKeywords}
                onChange={(e) => setNewCriteria(prev => ({ ...prev, excludeKeywords: e.target.value }))}
                data-testid="input-criteria-exclude"
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIsAdding(false)} data-testid="button-cancel-criteria">
              Cancel
            </Button>
            <Button 
              onClick={handleCreate} 
              disabled={!newCriteria.name.trim() || createMutation.isPending}
              data-testid="button-save-criteria"
            >
              {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
              Save Criteria
            </Button>
          </CardFooter>
        </Card>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : criteria.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Target className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Profile Criteria Yet</h3>
            <p className="text-muted-foreground text-sm max-w-sm">
              Define criteria to help your AI sidekick identify your ideal audience in your network.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {criteria.map((c) => (
            <Card key={c.id} data-testid={`criteria-card-${c.id}`}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{c.name}</CardTitle>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => deleteMutation.mutate(c.id)}
                    data-testid={`button-delete-criteria-${c.id}`}
                  >
                    <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {c.titleKeywords.length > 0 && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Titles: </span>
                    <span className="text-sm">{c.titleKeywords.join(', ')}</span>
                  </div>
                )}
                {c.industryKeywords.length > 0 && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Industries: </span>
                    <span className="text-sm">{c.industryKeywords.join(', ')}</span>
                  </div>
                )}
                {c.headlineKeywords.length > 0 && (
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Headlines: </span>
                    <span className="text-sm">{c.headlineKeywords.join(', ')}</span>
                  </div>
                )}
                {c.excludeKeywords.length > 0 && (
                  <div>
                    <span className="text-xs font-medium text-destructive">Exclude: </span>
                    <span className="text-sm text-muted-foreground">{c.excludeKeywords.join(', ')}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfileExamplesSection({ 
  examples, 
  isLoading, 
  queryClient 
}: { 
  examples: SidekickProfileExample[]; 
  isLoading: boolean; 
  queryClient: any;
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [isPositive, setIsPositive] = useState(true);
  const [newExample, setNewExample] = useState({ name: '', headline: '', reason: '' });

  const createMutation = useMutation({
    mutationFn: (data: any) => sidekickApi.profileExamples.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sidekick-profile-examples'] });
      setNewExample({ name: '', headline: '', reason: '' });
      setIsAdding(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sidekickApi.profileExamples.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sidekick-profile-examples'] }),
  });

  const handleCreate = () => {
    if (!newExample.name.trim()) return;
    createMutation.mutate({
      userId: DEMO_USER_ID,
      name: newExample.name,
      headline: newExample.headline || undefined,
      isPositive,
      reason: newExample.reason || undefined,
    });
  };

  const positiveExamples = examples.filter(e => e.isPositive);
  const negativeExamples = examples.filter(e => !e.isPositive);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">Profile Examples</h2>
          <p className="text-muted-foreground text-sm">
            Add examples of good and bad fits to train your AI sidekick.
          </p>
        </div>
        <Button onClick={() => setIsAdding(true)} disabled={isAdding} data-testid="button-add-profile-example">
          <Plus className="w-4 h-4 mr-2" />
          Add Example
        </Button>
      </div>

      {isAdding && (
        <Card className="border-primary/50 border-2">
          <CardHeader>
            <CardTitle className="text-lg">New Profile Example</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch 
                  checked={isPositive} 
                  onCheckedChange={setIsPositive}
                  data-testid="switch-profile-positive"
                />
                <Label className={cn(isPositive ? "text-green-600" : "text-red-600")}>
                  {isPositive ? "Good Fit" : "Bad Fit"}
                </Label>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Name</Label>
              <Input 
                placeholder="e.g., John Smith" 
                value={newExample.name}
                onChange={(e) => setNewExample(prev => ({ ...prev, name: e.target.value }))}
                data-testid="input-profile-name"
              />
            </div>
            <div className="space-y-2">
              <Label>Headline</Label>
              <Input 
                placeholder="e.g., CEO at TechStartup | Building the future of..." 
                value={newExample.headline}
                onChange={(e) => setNewExample(prev => ({ ...prev, headline: e.target.value }))}
                data-testid="input-profile-headline"
              />
            </div>
            <div className="space-y-2">
              <Label>Why is this a {isPositive ? 'good' : 'bad'} fit?</Label>
              <Textarea 
                placeholder="Explain your reasoning..." 
                value={newExample.reason}
                onChange={(e) => setNewExample(prev => ({ ...prev, reason: e.target.value }))}
                data-testid="input-profile-reason"
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIsAdding(false)} data-testid="button-cancel-profile-example">
              Cancel
            </Button>
            <Button 
              onClick={handleCreate} 
              disabled={!newExample.name.trim() || createMutation.isPending}
              data-testid="button-save-profile-example"
            >
              {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
              Save Example
            </Button>
          </CardFooter>
        </Card>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : examples.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <UserCheck className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Profile Examples Yet</h3>
            <p className="text-muted-foreground text-sm max-w-sm">
              Add examples of people who are a good or bad fit to help your AI learn your preferences.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="font-semibold flex items-center gap-2 text-green-600">
              <ThumbsUp className="w-4 h-4" />
              Good Fits ({positiveExamples.length})
            </h3>
            {positiveExamples.map((ex) => (
              <Card key={ex.id} className="border-green-200 bg-green-50/50" data-testid={`profile-example-${ex.id}`}>
                <CardContent className="py-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">{ex.name}</p>
                      {ex.headline && <p className="text-sm text-muted-foreground">{ex.headline}</p>}
                      {ex.reason && <p className="text-xs text-green-700 mt-1">{ex.reason}</p>}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => deleteMutation.mutate(ex.id)}
                      data-testid={`button-delete-profile-example-${ex.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {positiveExamples.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No good fit examples yet</p>
            )}
          </div>
          <div className="space-y-4">
            <h3 className="font-semibold flex items-center gap-2 text-red-600">
              <ThumbsDown className="w-4 h-4" />
              Bad Fits ({negativeExamples.length})
            </h3>
            {negativeExamples.map((ex) => (
              <Card key={ex.id} className="border-red-200 bg-red-50/50" data-testid={`profile-example-${ex.id}`}>
                <CardContent className="py-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">{ex.name}</p>
                      {ex.headline && <p className="text-sm text-muted-foreground">{ex.headline}</p>}
                      {ex.reason && <p className="text-xs text-red-700 mt-1">{ex.reason}</p>}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => deleteMutation.mutate(ex.id)}
                      data-testid={`button-delete-profile-example-${ex.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {negativeExamples.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No bad fit examples yet</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function PostExamplesSection({ 
  examples, 
  isLoading, 
  queryClient 
}: { 
  examples: SidekickPostExample[]; 
  isLoading: boolean; 
  queryClient: any;
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [isPositive, setIsPositive] = useState(true);
  const [newExample, setNewExample] = useState({ content: '', authorName: '', reason: '' });

  const createMutation = useMutation({
    mutationFn: (data: any) => sidekickApi.postExamples.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sidekick-post-examples'] });
      setNewExample({ content: '', authorName: '', reason: '' });
      setIsAdding(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sidekickApi.postExamples.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sidekick-post-examples'] }),
  });

  const handleCreate = () => {
    if (!newExample.content.trim()) return;
    createMutation.mutate({
      userId: DEMO_USER_ID,
      content: newExample.content,
      authorName: newExample.authorName || undefined,
      isPositive,
      reason: newExample.reason || undefined,
    });
  };

  const positiveExamples = examples.filter(e => e.isPositive);
  const negativeExamples = examples.filter(e => !e.isPositive);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">Content Examples</h2>
          <p className="text-muted-foreground text-sm">
            Add examples of posts you want to engage with (or avoid).
          </p>
        </div>
        <Button onClick={() => setIsAdding(true)} disabled={isAdding} data-testid="button-add-post-example">
          <Plus className="w-4 h-4 mr-2" />
          Add Example
        </Button>
      </div>

      {isAdding && (
        <Card className="border-primary/50 border-2">
          <CardHeader>
            <CardTitle className="text-lg">New Content Example</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch 
                  checked={isPositive} 
                  onCheckedChange={setIsPositive}
                  data-testid="switch-post-positive"
                />
                <Label className={cn(isPositive ? "text-green-600" : "text-red-600")}>
                  {isPositive ? "Engage" : "Ignore"}
                </Label>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Post Content</Label>
              <Textarea 
                placeholder="Paste the post content here..." 
                className="min-h-[120px]"
                value={newExample.content}
                onChange={(e) => setNewExample(prev => ({ ...prev, content: e.target.value }))}
                data-testid="input-post-content"
              />
            </div>
            <div className="space-y-2">
              <Label>Author Name (optional)</Label>
              <Input 
                placeholder="e.g., Jane Doe" 
                value={newExample.authorName}
                onChange={(e) => setNewExample(prev => ({ ...prev, authorName: e.target.value }))}
                data-testid="input-post-author"
              />
            </div>
            <div className="space-y-2">
              <Label>Why {isPositive ? 'engage with' : 'ignore'} this content?</Label>
              <Textarea 
                placeholder="Explain your reasoning..." 
                value={newExample.reason}
                onChange={(e) => setNewExample(prev => ({ ...prev, reason: e.target.value }))}
                data-testid="input-post-reason"
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIsAdding(false)} data-testid="button-cancel-post-example">
              Cancel
            </Button>
            <Button 
              onClick={handleCreate} 
              disabled={!newExample.content.trim() || createMutation.isPending}
              data-testid="button-save-post-example"
            >
              {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
              Save Example
            </Button>
          </CardFooter>
        </Card>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : examples.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <MessageSquare className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Content Examples Yet</h3>
            <p className="text-muted-foreground text-sm max-w-sm">
              Add examples of content you want to engage with to help your AI find similar opportunities.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="font-semibold flex items-center gap-2 text-green-600">
              <ThumbsUp className="w-4 h-4" />
              Engage ({positiveExamples.length})
            </h3>
            {positiveExamples.map((ex) => (
              <Card key={ex.id} className="border-green-200 bg-green-50/50" data-testid={`post-example-${ex.id}`}>
                <CardContent className="py-3">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1 min-w-0">
                      {ex.authorName && <p className="font-medium text-sm">{ex.authorName}</p>}
                      <p className="text-sm text-muted-foreground line-clamp-3">{ex.content}</p>
                      {ex.reason && <p className="text-xs text-green-700 mt-1">{ex.reason}</p>}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className="flex-shrink-0"
                      onClick={() => deleteMutation.mutate(ex.id)}
                      data-testid={`button-delete-post-example-${ex.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {positiveExamples.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No engage examples yet</p>
            )}
          </div>
          <div className="space-y-4">
            <h3 className="font-semibold flex items-center gap-2 text-red-600">
              <ThumbsDown className="w-4 h-4" />
              Ignore ({negativeExamples.length})
            </h3>
            {negativeExamples.map((ex) => (
              <Card key={ex.id} className="border-red-200 bg-red-50/50" data-testid={`post-example-${ex.id}`}>
                <CardContent className="py-3">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1 min-w-0">
                      {ex.authorName && <p className="font-medium text-sm">{ex.authorName}</p>}
                      <p className="text-sm text-muted-foreground line-clamp-3">{ex.content}</p>
                      {ex.reason && <p className="text-xs text-red-700 mt-1">{ex.reason}</p>}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className="flex-shrink-0"
                      onClick={() => deleteMutation.mutate(ex.id)}
                      data-testid={`button-delete-post-example-${ex.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {negativeExamples.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No ignore examples yet</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
