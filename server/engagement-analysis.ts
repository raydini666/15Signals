import { storage } from "./storage";
import { getLinkedInUserComments } from "./unipile";
import OpenAI from "openai";
import type { InsertConnectionComment, InsertConnectionEngagementPattern, LinkedinConnection } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

interface AnalysisProgress {
  runId: number;
  linkedinAccountId: number;
  status: "running" | "completed" | "failed";
  totalConnections: number;
  processedConnections: number;
  failedConnections: number;
  currentConnection?: string;
  error?: string;
}

const activeAnalyses: Map<number, AnalysisProgress> = new Map();

export function getAnalysisProgress(linkedinAccountId: number): AnalysisProgress | null {
  return activeAnalyses.get(linkedinAccountId) || null;
}

export async function startEngagementAnalysis(
  linkedinAccountId: number,
  unipileAccountId: string,
  batchSize: number = 20
): Promise<AnalysisProgress> {
  const existing = activeAnalyses.get(linkedinAccountId);
  if (existing?.status === "running") {
    throw new Error("Analysis already in progress for this account");
  }

  const connections = await storage.getConnectionsByAccountId(linkedinAccountId, batchSize);
  
  if (connections.length === 0) {
    throw new Error("No connections found. Please sync your network first.");
  }

  const run = await storage.createAnalysisRun({
    linkedinAccountId,
    status: "running",
    totalConnections: connections.length,
    processedConnections: 0,
    failedConnections: 0,
  });

  const progress: AnalysisProgress = {
    runId: run.id,
    linkedinAccountId,
    status: "running",
    totalConnections: connections.length,
    processedConnections: 0,
    failedConnections: 0,
  };

  activeAnalyses.set(linkedinAccountId, progress);

  processConnectionsBatch(run.id, linkedinAccountId, unipileAccountId, connections);

  return progress;
}

async function processConnectionsBatch(
  runId: number,
  linkedinAccountId: number,
  unipileAccountId: string,
  connections: LinkedinConnection[]
): Promise<void> {
  let processed = 0;
  let failed = 0;

  const updateProgress = (updates: Partial<AnalysisProgress>) => {
    const current = activeAnalyses.get(linkedinAccountId);
    if (current) {
      activeAnalyses.set(linkedinAccountId, { ...current, ...updates });
    }
  };

  for (const connection of connections) {
    try {
      updateProgress({
        currentConnection: `${connection.firstName || ''} ${connection.lastName || ''}`.trim() || connection.memberUrn,
      });

      const identifier = connection.publicIdentifier || connection.memberId || connection.memberUrn;
      
      const commentsResponse = await getLinkedInUserComments(unipileAccountId, identifier);
      const comments = commentsResponse?.items || [];

      if (comments.length > 0) {
        const commentRecords: InsertConnectionComment[] = comments.map((c: any) => ({
          linkedinAccountId,
          memberUrn: connection.memberUrn,
          commentId: c.id || `${Date.now()}-${Math.random()}`,
          postId: c.post_id,
          postAuthorName: c.post_author_name,
          postContent: c.post_text?.substring(0, 1000),
          commentText: c.text || c.comment_text || '',
          commentedAt: c.created_at ? new Date(c.created_at) : null,
        }));

        await storage.upsertConnectionComments(commentRecords);

        const pattern = await analyzeEngagementPattern(
          linkedinAccountId,
          connection.memberUrn,
          commentRecords.map(c => c.commentText)
        );
        
        if (pattern) {
          await storage.upsertEngagementPattern(pattern);
        }
      }

      processed++;
      updateProgress({ processedConnections: processed });
      
      await storage.updateAnalysisRun(runId, {
        processedConnections: processed,
        currentMemberUrn: connection.memberUrn,
      });

      await delay(1000 + Math.random() * 2000);

    } catch (error: any) {
      console.error(`Error processing ${connection.memberUrn}:`, error.message);
      failed++;
      updateProgress({ failedConnections: failed });
      await storage.updateAnalysisRun(runId, { failedConnections: failed });
    }
  }

  updateProgress({
    status: "completed",
    currentConnection: undefined,
  });

  await storage.updateAnalysisRun(runId, {
    status: "completed",
    completedAt: new Date(),
  });
}

async function analyzeEngagementPattern(
  linkedinAccountId: number,
  memberUrn: string,
  commentTexts: string[]
): Promise<InsertConnectionEngagementPattern | null> {
  if (commentTexts.length === 0) return null;

  const avgLength = Math.round(
    commentTexts.reduce((sum, t) => sum + t.length, 0) / commentTexts.length
  );

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You analyze LinkedIn comments to identify engagement patterns. 
Return a JSON object with:
- topics: array of 3-5 main topics/themes they engage with
- industries: array of 1-3 industries they seem interested in
- contentTypes: array of content types (e.g., "thought leadership", "how-to", "news", "personal stories")
- engagementFrequency: "high", "medium", or "low" based on comment depth/thoughtfulness
- engagementScore: 1-100 score of how valuable this connection is for engagement
- summary: 1-2 sentence summary of their engagement style`
        },
        {
          role: "user",
          content: `Analyze these ${commentTexts.length} comments from a LinkedIn connection:

${commentTexts.slice(0, 10).join('\n\n---\n\n')}`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const result = JSON.parse(response.choices[0]?.message?.content || "{}");

    return {
      linkedinAccountId,
      memberUrn,
      topics: result.topics || [],
      industries: result.industries || [],
      contentTypes: result.contentTypes || [],
      engagementFrequency: result.engagementFrequency || "medium",
      avgCommentLength: avgLength,
      commentCount: commentTexts.length,
      engagementScore: result.engagementScore || 50,
      summary: result.summary || null,
    };
  } catch (error: any) {
    console.error("AI analysis error:", error.message);
    return {
      linkedinAccountId,
      memberUrn,
      topics: [],
      industries: [],
      contentTypes: [],
      engagementFrequency: "unknown",
      avgCommentLength: avgLength,
      commentCount: commentTexts.length,
      engagementScore: 30,
      summary: null,
    };
  }
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
