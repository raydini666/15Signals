import OpenAI from "openai";
import { db } from "./db";
import { sidekickEmbeddings } from "@shared/schema";
import { eq, and } from "drizzle-orm";

function getOpenAI(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY || process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  if (!apiKey) {
    console.warn("No OpenAI API key configured for embeddings");
    return null;
  }
  return new OpenAI({ apiKey });
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  const openai = getOpenAI();
  if (!openai) return null;

  try {
    const response = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: text.slice(0, 8000),
    });
    return response.data[0].embedding;
  } catch (error) {
    console.error("Failed to generate embedding:", error);
    return null;
  }
}

export async function storeEmbedding(
  userId: number,
  contentType: string,
  contentId: string,
  contentText: string,
  metadata?: any
): Promise<void> {
  const embedding = await generateEmbedding(contentText);
  if (!embedding) {
    console.error("Could not generate embedding for:", contentId);
    return;
  }

  await db
    .insert(sidekickEmbeddings)
    .values({
      userId,
      contentType,
      contentId,
      contentText,
      embedding,
      metadata,
    })
    .onConflictDoUpdate({
      target: [sidekickEmbeddings.userId, sidekickEmbeddings.contentType, sidekickEmbeddings.contentId],
      set: {
        contentText,
        embedding,
        metadata,
        updatedAt: new Date(),
      },
    });
}

export async function embedUserProfile(userId: number, profile: {
  businessDescription?: string;
  targetAudience?: string;
  valueProposition?: string;
  signatureTopics?: string[];
}): Promise<void> {
  const profileText = [
    profile.businessDescription,
    profile.targetAudience ? `Target audience: ${profile.targetAudience}` : "",
    profile.valueProposition ? `Value proposition: ${profile.valueProposition}` : "",
    profile.signatureTopics?.length ? `Expertise topics: ${profile.signatureTopics.join(", ")}` : "",
  ].filter(Boolean).join("\n\n");

  if (profileText) {
    await storeEmbedding(userId, "profile", "main", profileText, { source: "business_profile" });
  }
}

export async function embedTopics(userId: number, topics: string[]): Promise<void> {
  for (const topic of topics) {
    await storeEmbedding(userId, "topic", topic.toLowerCase().replace(/\s+/g, "_"), topic, { original: topic });
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
  return magnitude === 0 ? 0 : dotProduct / magnitude;
}

function parseEmbedding(embedding: unknown): number[] {
  if (Array.isArray(embedding)) {
    return embedding.map(v => typeof v === 'number' ? v : parseFloat(v));
  }
  if (typeof embedding === 'string') {
    try {
      const parsed = JSON.parse(embedding);
      return Array.isArray(parsed) ? parsed.map(v => parseFloat(v)) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function findSimilarContent(
  userId: number,
  queryText: string,
  contentTypes?: string[],
  limit: number = 10
): Promise<Array<{
  contentType: string;
  contentId: string;
  contentText: string;
  similarity: number;
  metadata: any;
}>> {
  const queryEmbedding = await generateEmbedding(queryText);
  if (!queryEmbedding) return [];

  const allEmbeddings = await db
    .select()
    .from(sidekickEmbeddings)
    .where(eq(sidekickEmbeddings.userId, userId));

  const filtered = contentTypes
    ? allEmbeddings.filter(e => contentTypes.includes(e.contentType))
    : allEmbeddings;

  const scored = filtered.map(e => {
    const embeddingVector = parseEmbedding(e.embedding);
    return {
      contentType: e.contentType,
      contentId: e.contentId,
      contentText: e.contentText,
      similarity: embeddingVector.length > 0 ? cosineSimilarity(queryEmbedding, embeddingVector) : 0,
      metadata: e.metadata,
    };
  });

  return scored
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

export async function getContentRelevanceScore(
  userId: number,
  content: string
): Promise<number> {
  const similar = await findSimilarContent(userId, content, ["profile", "topic"], 5);
  if (similar.length === 0) return 0;
  
  const avgSimilarity = similar.reduce((sum, s) => sum + s.similarity, 0) / similar.length;
  return Math.round(avgSimilarity * 100);
}
