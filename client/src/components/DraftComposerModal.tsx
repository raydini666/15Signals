import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Sparkles, 
  Copy, 
  Check, 
  Bookmark,
  ExternalLink,
  RefreshCw,
  Linkedin,
  Twitter,
  Globe,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Article {
  id: number;
  title: string | null;
  content: string;
  sourceUrl: string | null;
  source: string;
  authorName: string | null;
}

interface DraftComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
  article: Article | null;
  userId: number;
}

interface ChannelConfig {
  id: string;
  name: string;
  icon: React.ReactNode;
  maxLength: number;
  placeholder: string;
}

const CHANNELS: ChannelConfig[] = [
  {
    id: 'linkedin',
    name: 'LinkedIn',
    icon: <Linkedin className="w-4 h-4" />,
    maxLength: 3000,
    placeholder: 'Professional thought leadership post...'
  },
  {
    id: 'twitter',
    name: 'Twitter/X',
    icon: <Twitter className="w-4 h-4" />,
    maxLength: 280,
    placeholder: 'Concise, engaging tweet...'
  },
  {
    id: 'threads',
    name: 'Threads',
    icon: <Globe className="w-4 h-4" />,
    maxLength: 500,
    placeholder: 'Casual, conversational post...'
  }
];

export default function DraftComposerModal({ 
  isOpen, 
  onClose, 
  article,
  userId 
}: DraftComposerModalProps) {
  const [activeChannel, setActiveChannel] = useState('linkedin');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  const generateMutation = useMutation({
    mutationFn: async ({ channel, articleContent }: { channel: string; articleContent: string }) => {
      const response = await fetch('/api/intelligence/generate-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          channel,
          sourceContent: articleContent,
          sourceTitle: article?.title,
          sourceUrl: article?.sourceUrl,
        }),
      });
      
      if (!response.ok) throw new Error('Failed to generate draft');
      return response.json();
    },
    onSuccess: (data) => {
      setDrafts(prev => ({
        ...prev,
        [activeChannel]: data.draft
      }));
    }
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/intelligence/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          channel: activeChannel,
          draftContent: drafts[activeChannel],
          sourceContentId: article?.id,
          sourceUrl: article?.sourceUrl,
          sourceTitle: article?.title,
        }),
      });
      
      if (!response.ok) throw new Error('Failed to save draft');
      return response.json();
    }
  });

  const handleGenerate = () => {
    if (!article) return;
    generateMutation.mutate({
      channel: activeChannel,
      articleContent: article.content
    });
  };

  const handleCopy = () => {
    const draft = drafts[activeChannel];
    if (draft) {
      navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const currentChannel = CHANNELS.find(c => c.id === activeChannel)!;
  const currentDraft = drafts[activeChannel] || '';
  const charCount = currentDraft.length;
  const isOverLimit = charCount > currentChannel.maxLength;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Draft Post
          </DialogTitle>
          <DialogDescription>
            Create a post based on this article for your chosen platform
          </DialogDescription>
        </DialogHeader>

        {article && (
          <div className="bg-muted/50 rounded-lg p-3 mb-4">
            <h4 className="font-medium text-sm line-clamp-1">{article.title}</h4>
            <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
              {article.content.slice(0, 150)}...
            </p>
            {article.sourceUrl && (
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 mt-1 text-xs"
                onClick={() => window.open(article.sourceUrl!, '_blank')}
              >
                <ExternalLink className="w-3 h-3 mr-1" />
                View original
              </Button>
            )}
          </div>
        )}

        <Tabs value={activeChannel} onValueChange={setActiveChannel}>
          <TabsList className="w-full">
            {CHANNELS.map(channel => (
              <TabsTrigger 
                key={channel.id} 
                value={channel.id}
                className="flex-1 gap-2 font-bold text-red-600"
                data-testid={`channel-${channel.id}`}
              >
                {channel.icon}
                {channel.name}
              </TabsTrigger>
            ))}
          </TabsList>

          {CHANNELS.map(channel => (
            <TabsContent key={channel.id} value={channel.id} className="mt-4">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    Max {channel.maxLength} characters
                  </span>
                  <Button
                    size="sm"
                    onClick={handleGenerate}
                    disabled={generateMutation.isPending || !article}
                    data-testid="button-generate"
                  >
                    {generateMutation.isPending ? (
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4 mr-2" />
                    )}
                    Generate Draft
                  </Button>
                </div>

                {generateMutation.isPending ? (
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-5/6" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                ) : (
                  <div className="relative">
                    <Textarea
                      value={drafts[channel.id] || ''}
                      onChange={(e) => setDrafts(prev => ({
                        ...prev,
                        [channel.id]: e.target.value
                      }))}
                      placeholder={channel.placeholder}
                      className="min-h-[200px] resize-none"
                      data-testid="textarea-draft"
                    />
                    <div className={cn(
                      "absolute bottom-2 right-2 text-xs",
                      isOverLimit ? "text-destructive" : "text-muted-foreground"
                    )}>
                      {charCount}/{channel.maxLength}
                    </div>
                  </div>
                )}

                {generateMutation.isError && (
                  <div className="flex items-center gap-2 text-destructive text-sm">
                    <AlertCircle className="w-4 h-4" />
                    Failed to generate draft. Please try again.
                  </div>
                )}

                <div className="flex justify-between items-center pt-2">
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopy}
                      disabled={!currentDraft}
                      data-testid="button-copy-draft"
                    >
                      {copied ? (
                        <Check className="w-4 h-4 mr-2 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4 mr-2" />
                      )}
                      {copied ? 'Copied!' : 'Copy'}
                    </Button>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => saveMutation.mutate()}
                      disabled={!currentDraft || saveMutation.isPending}
                      data-testid="button-save-draft"
                    >
                      <Bookmark className="w-4 h-4 mr-2" />
                      Save Draft
                    </Button>
                    <Button
                      onClick={onClose}
                      data-testid="button-done"
                    >
                      Done
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
