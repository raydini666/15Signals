import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Send, Loader2, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface CommentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  post: {
    id?: string;
    social_id?: string;
    text?: string;
    content?: string;
    author?: { name?: string };
    authorName?: string;
    share_url?: string;
    sourceUrl?: string;
  } | null;
  unipileAccountId: string;
  userId: number;
}

export function CommentDialog({ isOpen, onClose, post, unipileAccountId, userId }: CommentDialogProps) {
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!post || !commentText.trim()) return;
    
    const postSocialId = post.social_id;
    if (!postSocialId) {
      toast.error('Cannot comment - post ID not available');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/linkedin/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          unipileAccountId,
          postSocialId,
          text: commentText.trim(),
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Comment posted successfully!');
        setCommentText('');
        onClose();
      } else {
        toast.error(data.error || 'Failed to post comment');
      }
    } catch (error: any) {
      console.error('Comment error:', error);
      toast.error('Failed to post comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const postContent = post?.text || post?.content || '';
  const truncatedContent = postContent.length > 300 ? postContent.slice(0, 300) + '...' : postContent;
  const authorName = post?.author?.name || post?.authorName || 'Unknown';
  const postUrl = post?.share_url || post?.sourceUrl;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            Post a Comment
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {post && (
            <div className="p-3 bg-muted/50 rounded-lg border space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">{authorName}</span>
                {postUrl && (
                  <a 
                    href={postUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-primary"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
              <p className="text-sm text-muted-foreground line-clamp-4">
                {truncatedContent}
              </p>
              {post.social_id && (
                <Badge variant="outline" className="text-xs">
                  LinkedIn Post
                </Badge>
              )}
            </div>
          )}
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Your comment</label>
            <Textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a thoughtful comment..."
              className="min-h-[120px] resize-none"
              maxLength={1250}
              data-testid="textarea-comment"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Be authentic and add value to the conversation</span>
              <span>{commentText.length}/1250</span>
            </div>
          </div>
          
          <div className="flex gap-3 justify-end">
            <Button 
              variant="outline" 
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={isSubmitting || !commentText.trim() || !post?.social_id}
              className="gap-2"
              data-testid="button-submit-comment"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Posting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Post Comment
                </>
              )}
            </Button>
          </div>
          
          {!post?.social_id && post && (
            <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded">
              This post doesn't have a LinkedIn ID. Comments can only be posted on LinkedIn posts with a valid social_id.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
