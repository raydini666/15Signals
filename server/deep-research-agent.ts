import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";
import { db } from "./db";
import { researchBriefings, dailyInspiration, topicEngagement, sidekickTopics, automationLogs } from "@shared/schema";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import { storage } from "./storage";

// Use Replit AI integrations OpenAI key if available
if (process.env.AI_INTEGRATIONS_OPENAI_API_KEY && !process.env.OPENAI_API_KEY) {
  process.env.OPENAI_API_KEY = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
}
if (process.env.AI_INTEGRATIONS_OPENAI_BASE_URL && !process.env.OPENAI_BASE_URL) {
  process.env.OPENAI_BASE_URL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
}

const JINA_API_KEY = process.env.JINA_API_KEY;
const NEWSAPI_KEY = process.env.NEWSAPI_KEY;

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

interface ResearchState {
  topic: string;
  searchResults: SearchResult[];
  iteration: number;
  maxIterations: number;
  qualityScore: number;
  needsMoreResearch: boolean;
}

async function jinaSearch(query: string): Promise<SearchResult[]> {
  if (!JINA_API_KEY) {
    console.log("JINA_API_KEY not configured, skipping Jina search");
    return [];
  }

  try {
    const response = await fetch(`https://s.jina.ai/${encodeURIComponent(query)}`, {
      headers: {
        "Authorization": `Bearer ${JINA_API_KEY}`,
        "Accept": "application/json",
        "X-Return-Format": "markdown"
      }
    });

    if (!response.ok) {
      console.error("Jina search error:", response.status);
      return [];
    }

    const data = await response.json();
    
    if (data.data && Array.isArray(data.data)) {
      return data.data.slice(0, 5).map((item: any) => ({
        title: item.title || "Untitled",
        url: item.url || "",
        snippet: item.description || item.content?.substring(0, 300) || "",
        source: "jina"
      }));
    }

    return [];
  } catch (error) {
    console.error("Jina search error:", error);
    return [];
  }
}

async function newsApiSearch(query: string): Promise<SearchResult[]> {
  if (!NEWSAPI_KEY) {
    console.log("NEWSAPI_KEY not configured, skipping NewsAPI search");
    return [];
  }

  try {
    const url = new URL("https://newsapi.org/v2/everything");
    url.searchParams.set("q", query);
    url.searchParams.set("language", "en");
    url.searchParams.set("sortBy", "publishedAt");
    url.searchParams.set("pageSize", "5");
    url.searchParams.set("apiKey", NEWSAPI_KEY);

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      console.error("NewsAPI error:", response.status);
      return [];
    }

    const data = await response.json();
    
    if (data.articles && Array.isArray(data.articles)) {
      return data.articles.map((article: any) => ({
        title: article.title || "Untitled",
        url: article.url || "",
        snippet: article.description || "",
        source: "newsapi"
      }));
    }

    return [];
  } catch (error) {
    console.error("NewsAPI search error:", error);
    return [];
  }
}

async function searchAllSources(query: string): Promise<SearchResult[]> {
  const [jinaResults, newsResults] = await Promise.all([
    jinaSearch(query),
    newsApiSearch(query)
  ]);

  return [...jinaResults, ...newsResults];
}

function getOpenAI() {
  return new ChatOpenAI({
    modelName: "gpt-4o-mini",
    temperature: 0.3,
  });
}

const researchEvaluationSchema = z.object({
  qualityScore: z.number().min(1).max(10).describe("Quality score from 1-10 based on relevance, recency, and depth"),
  needsMoreResearch: z.boolean().describe("Whether more research is needed"),
  refinedQuery: z.string().optional().describe("If more research needed, a refined search query"),
  reasoning: z.string().describe("Brief explanation of the evaluation")
});

const briefingSynthesisSchema = z.object({
  title: z.string().describe("Catchy title summarizing the research"),
  summary: z.string().describe("2-3 paragraph executive summary of key findings"),
  keyInsights: z.array(z.object({
    insight: z.string(),
    importance: z.enum(["high", "medium", "low"]),
    actionable: z.boolean()
  })).describe("List of key insights from the research"),
  contentIdeas: z.array(z.string()).describe("5 LinkedIn post ideas based on the research"),
  qualityScore: z.number().min(1).max(10).describe("Overall quality score of the briefing")
});

async function evaluateResearch(state: ResearchState): Promise<{ qualityScore: number; needsMoreResearch: boolean; refinedQuery?: string }> {
  const model = getOpenAI();
  
  const sourceSummary = state.searchResults
    .map(r => `- ${r.title}: ${r.snippet.substring(0, 150)}...`)
    .join("\n");

  const response = await model.invoke([
    new SystemMessage(`You are a research quality evaluator. Analyze the search results and determine if they provide sufficient, high-quality information about the topic.

Consider:
- Relevance to the topic
- Recency of information
- Diversity of perspectives
- Depth of coverage
- Actionability for LinkedIn content creation

Respond in JSON format matching this schema:
{
  "qualityScore": number (1-10),
  "needsMoreResearch": boolean,
  "refinedQuery": string (optional, only if needsMoreResearch is true),
  "reasoning": string
}`),
    new HumanMessage(`Topic: "${state.topic}"

Current iteration: ${state.iteration}/${state.maxIterations}
Number of sources found: ${state.searchResults.length}

Sources summary:
${sourceSummary}

Evaluate the quality and determine if more research is needed.`)
  ]);

  try {
    const content = response.content.toString();
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        qualityScore: parsed.qualityScore || 5,
        needsMoreResearch: parsed.needsMoreResearch && state.iteration < state.maxIterations,
        refinedQuery: parsed.refinedQuery
      };
    }
  } catch (e) {
    console.error("Failed to parse evaluation response:", e);
  }

  return { qualityScore: 5, needsMoreResearch: false };
}

async function synthesizeBriefing(topic: string, results: SearchResult[]): Promise<{
  title: string;
  summary: string;
  keyInsights: any[];
  contentIdeas: string[];
  qualityScore: number;
}> {
  const model = getOpenAI();

  const sourcesText = results
    .map(r => `Source: ${r.title}\nURL: ${r.url}\nContent: ${r.snippet}`)
    .join("\n\n---\n\n");

  const response = await model.invoke([
    new SystemMessage(`You are a LinkedIn thought leadership strategist. Synthesize research into a briefing that helps professionals create authoritative content.

Create a comprehensive briefing that:
1. Summarizes the key trends and news
2. Identifies actionable insights for LinkedIn posts
3. Suggests 5 specific post ideas with hooks

Respond in JSON format:
{
  "title": "Catchy briefing title",
  "summary": "2-3 paragraph executive summary",
  "keyInsights": [
    { "insight": "...", "importance": "high|medium|low", "actionable": true|false }
  ],
  "contentIdeas": ["Post idea 1 with hook...", "Post idea 2...", ...],
  "qualityScore": number (1-10)
}`),
    new HumanMessage(`Topic: "${topic}"

Research sources:
${sourcesText}

Create a comprehensive briefing for LinkedIn content creation.`)
  ]);

  try {
    const content = response.content.toString();
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        title: parsed.title || `Research Briefing: ${topic}`,
        summary: parsed.summary || "No summary available",
        keyInsights: parsed.keyInsights || [],
        contentIdeas: parsed.contentIdeas || [],
        qualityScore: parsed.qualityScore || 5
      };
    }
  } catch (e) {
    console.error("Failed to parse synthesis response:", e);
  }

  return {
    title: `Research Briefing: ${topic}`,
    summary: "Unable to synthesize research",
    keyInsights: [],
    contentIdeas: [],
    qualityScore: 1
  };
}

export async function runDeepResearch(userId: number, topics: string[], field?: string): Promise<{
  briefingId: number;
  title: string;
  summary: string;
  keyInsights: any[];
  contentIdeas: string[];
  sources: SearchResult[];
  iterations: number;
  qualityScore: number;
}> {
  console.log(`Starting deep research for user ${userId} on topics:`, topics);

  const startTime = Date.now();
  
  // Create automation log entry
  const log = await storage.createAutomationLog({
    userId,
    provider: 'sidekick',
    taskType: 'deep_research',
    status: 'running',
    query: topics.join(', '),
    parameters: { topics, field: field || 'general', maxIterations: 3 },
  });

  try {
    const maxIterations = 3;
    let allResults: SearchResult[] = [];
    let totalIterations = 0;

    for (const topic of topics) {
      let state: ResearchState = {
        topic,
        searchResults: [],
        iteration: 1,
        maxIterations,
        qualityScore: 0,
        needsMoreResearch: true
      };

      while (state.needsMoreResearch && state.iteration <= maxIterations) {
        console.log(`Research iteration ${state.iteration} for topic: ${topic}`);
        
        const query = state.iteration === 1 
          ? `${topic} latest news trends 2024 2025`
          : topic;

        const results = await searchAllSources(query);
        state.searchResults = [...state.searchResults, ...results];
        
        const evaluation = await evaluateResearch(state);
        state.qualityScore = evaluation.qualityScore;
        state.needsMoreResearch = evaluation.needsMoreResearch;
        
        if (evaluation.needsMoreResearch && evaluation.refinedQuery) {
          console.log(`Refining search with: ${evaluation.refinedQuery}`);
          const refinedResults = await searchAllSources(evaluation.refinedQuery);
          state.searchResults = [...state.searchResults, ...refinedResults];
        }

        state.iteration++;
        totalIterations++;
      }

      const uniqueResults = state.searchResults.filter((r, i, arr) => 
        arr.findIndex(x => x.url === r.url) === i
      );
      allResults = [...allResults, ...uniqueResults];
    }

    const uniqueAllResults = allResults.filter((r, i, arr) => 
      arr.findIndex(x => x.url === r.url) === i
    ).slice(0, 20);

    console.log(`Synthesizing ${uniqueAllResults.length} sources into briefing...`);
    
    const briefing = await synthesizeBriefing(topics.join(", "), uniqueAllResults);

    const [insertedBriefing] = await db.insert(researchBriefings).values({
      userId,
      topics,
      title: briefing.title,
      summary: briefing.summary,
      keyInsights: briefing.keyInsights,
      sources: uniqueAllResults.map(r => ({ title: r.title, url: r.url, snippet: r.snippet, source: r.source })),
      contentIdeas: briefing.contentIdeas,
      searchIterations: totalIterations,
      qualityScore: briefing.qualityScore,
      status: "completed"
    }).returning();

    for (const idea of briefing.contentIdeas.slice(0, 10)) {
      const matchingSource = uniqueAllResults.find(r => 
        idea.toLowerCase().includes(r.title.toLowerCase().split(" ")[0])
      );

      await db.insert(dailyInspiration).values({
        userId,
        briefingId: insertedBriefing.id,
        title: idea.substring(0, 100),
        summary: idea,
        sourceUrl: matchingSource?.url,
        sourceName: matchingSource?.source,
        topic: topics[0],
        contentIdea: idea,
        relevanceScore: briefing.qualityScore * 10,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      });
    }

    console.log(`Deep research complete. Briefing ID: ${insertedBriefing.id}`);

    // Update automation log with completion
    await storage.updateAutomationLog(log.id, {
      status: 'completed',
      itemsFound: uniqueAllResults.length,
      durationMs: Date.now() - startTime,
    });

    return {
      briefingId: insertedBriefing.id,
      title: briefing.title,
      summary: briefing.summary,
      keyInsights: briefing.keyInsights,
      contentIdeas: briefing.contentIdeas,
      sources: uniqueAllResults,
      iterations: totalIterations,
      qualityScore: briefing.qualityScore
    };
  } catch (error) {
    console.error(`Deep research failed:`, error);
    
    // Update automation log with failure
    await storage.updateAutomationLog(log.id, {
      status: 'failed',
      durationMs: Date.now() - startTime,
    });
    
    throw error;
  }
}

export async function getUserTopics(userId: number): Promise<string[]> {
  const savedTopics = await db.select()
    .from(sidekickTopics)
    .where(eq(sidekickTopics.userId, userId));

  if (savedTopics.length > 0) {
    return savedTopics.map(t => t.name);
  }

  const engagedTopics = await db.select()
    .from(topicEngagement)
    .where(eq(topicEngagement.userId, userId))
    .orderBy(desc(topicEngagement.engagementCount))
    .limit(5);

  if (engagedTopics.length > 0) {
    return engagedTopics.map(t => t.topic);
  }

  return ["thought leadership", "personal branding", "B2B marketing"];
}

export async function trackTopicEngagement(userId: number, topic: string, source: string = "click"): Promise<void> {
  await db.insert(topicEngagement)
    .values({
      userId,
      topic,
      engagementCount: 1,
      lastEngagedAt: new Date(),
      source
    })
    .onConflictDoUpdate({
      target: [topicEngagement.userId, topicEngagement.topic],
      set: {
        engagementCount: sql`${topicEngagement.engagementCount} + 1`,
        lastEngagedAt: new Date(),
        source
      }
    });
}

export async function getRecentBriefings(userId: number, limit: number = 10): Promise<any[]> {
  return await db.select()
    .from(researchBriefings)
    .where(eq(researchBriefings.userId, userId))
    .orderBy(desc(researchBriefings.createdAt))
    .limit(limit);
}

export async function getDailyInspiration(userId: number): Promise<any[]> {
  const now = new Date();
  
  return await db.select()
    .from(dailyInspiration)
    .where(
      and(
        eq(dailyInspiration.userId, userId),
        eq(dailyInspiration.isRead, false)
      )
    )
    .orderBy(desc(dailyInspiration.relevanceScore))
    .limit(20);
}

export async function markInspirationRead(inspirationId: number): Promise<void> {
  await db.update(dailyInspiration)
    .set({ isRead: true })
    .where(eq(dailyInspiration.id, inspirationId));
}

export async function saveInspiration(inspirationId: number): Promise<void> {
  await db.update(dailyInspiration)
    .set({ isSaved: true })
    .where(eq(dailyInspiration.id, inspirationId));
}
