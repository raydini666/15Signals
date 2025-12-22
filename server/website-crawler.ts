import OpenAI from "openai";
import { db } from "./db";
import { userBusinessProfiles } from "@shared/schema";
import { eq } from "drizzle-orm";

const JINA_API_KEY = process.env.JINA_API_KEY;

function getOpenAI(): OpenAI | null {
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY;
  const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
  
  if (!apiKey) return null;
  
  return new OpenAI({
    apiKey,
    baseURL: baseURL || undefined,
  });
}

interface CrawlResult {
  url: string;
  title: string;
  content: string;
}

interface BusinessProfile {
  businessName: string;
  businessDescription: string;
  industry: string;
  targetAudience: string;
  valueProposition: string;
  keyProducts: string[];
  suggestedSegments: SuggestedSegment[];
}

export interface SuggestedSegment {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  relevanceScore: number;
  isSelected: boolean;
}

async function crawlWebsite(url: string): Promise<CrawlResult> {
  const headers: Record<string, string> = {
    "Accept": "application/json",
    "X-Return-Format": "markdown",
  };
  
  if (JINA_API_KEY) {
    headers["Authorization"] = `Bearer ${JINA_API_KEY}`;
  }
  
  let response;
  try {
    response = await fetch(`https://r.jina.ai/${url}`, { headers });
  } catch (error: any) {
    throw new Error(`Failed to connect to website: ${error.message || 'Network error'}`);
  }
  
  if (!response.ok) {
    throw new Error(`Failed to crawl website: ${response.status} ${response.statusText}`);
  }
  
  const text = await response.text();
  
  if (!text || text.trim().length < 100) {
    throw new Error("Website content is too short or empty. Please check the URL.");
  }
  
  return {
    url,
    title: url,
    content: text.slice(0, 15000),
  };
}

async function analyzeWebsiteContent(content: string, currentGoal: string): Promise<BusinessProfile> {
  const openai = getOpenAI();
  
  if (!openai) {
    throw new Error("OpenAI not configured");
  }
  
  const goalContext: Record<string, string> = {
    build_authority: "establishing thought leadership and expert positioning",
    generate_leads: "attracting potential customers and driving sales",
    grow_network: "expanding professional connections and visibility",
    thought_leadership: "shaping industry conversations and trends",
  };
  
  const prompt = `Analyze this website content and extract business information. The user's goal is ${goalContext[currentGoal] || "building professional authority"}.

Website Content:
${content}

Return a JSON object with the following structure:
{
  "businessName": "The company/person name",
  "businessDescription": "A 2-3 sentence description of what they do",
  "industry": "The primary industry or sector",
  "targetAudience": "Who they serve/target audience",
  "valueProposition": "Their main value proposition or unique selling point",
  "keyProducts": ["List", "of", "products", "or", "services"],
  "suggestedSegments": [
    {
      "id": "segment-1",
      "name": "Segment Name",
      "description": "Why this segment matters for their goal",
      "keywords": ["relevant", "research", "keywords"],
      "relevanceScore": 85,
      "isSelected": true
    }
  ]
}

Generate 4-6 suggested audience segments that would be most relevant for engaging with content related to ${goalContext[currentGoal]}. Each segment should have:
- A clear name (e.g., "Tech Founders", "Marketing Leaders", "SaaS Decision Makers")
- A brief description of why this segment is relevant
- 3-5 keywords that would be useful for research
- A relevance score (0-100) based on how well it fits their goal
- isSelected: true for the top 3 most relevant segments

Return ONLY valid JSON, no markdown formatting.`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    max_tokens: 2000,
  });
  
  const responseText = response.choices[0]?.message?.content || "";
  
  try {
    const cleanedJson = responseText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(cleanedJson);
    
    // Validate required fields and provide defaults
    const validatedProfile: BusinessProfile = {
      businessName: parsed.businessName || "Unknown Business",
      businessDescription: parsed.businessDescription || "",
      industry: parsed.industry || "General",
      targetAudience: parsed.targetAudience || "",
      valueProposition: parsed.valueProposition || "",
      keyProducts: Array.isArray(parsed.keyProducts) ? parsed.keyProducts : [],
      suggestedSegments: Array.isArray(parsed.suggestedSegments) 
        ? parsed.suggestedSegments.map((seg: any, idx: number) => ({
            id: seg.id || `segment-${idx + 1}`,
            name: seg.name || "Unnamed Segment",
            description: seg.description || "",
            keywords: Array.isArray(seg.keywords) ? seg.keywords : [],
            relevanceScore: typeof seg.relevanceScore === 'number' ? seg.relevanceScore : 50,
            isSelected: typeof seg.isSelected === 'boolean' ? seg.isSelected : idx < 3,
          }))
        : [],
    };
    
    return validatedProfile;
  } catch (error) {
    console.error("Failed to parse AI response:", responseText, error);
    throw new Error("Failed to analyze website content. Please try again.");
  }
}

export async function crawlAndAnalyzeWebsite(userId: number, websiteUrl: string, currentGoal: string = "build_authority") {
  await db
    .insert(userBusinessProfiles)
    .values({
      userId,
      websiteUrl,
      crawlStatus: "crawling",
      currentGoal,
    })
    .onConflictDoUpdate({
      target: userBusinessProfiles.userId,
      set: {
        websiteUrl,
        crawlStatus: "crawling",
        currentGoal,
        updatedAt: new Date(),
      },
    });
  
  try {
    const crawlResult = await crawlWebsite(websiteUrl);
    const profile = await analyzeWebsiteContent(crawlResult.content, currentGoal);
    
    await db
      .update(userBusinessProfiles)
      .set({
        businessName: profile.businessName,
        businessDescription: profile.businessDescription,
        industry: profile.industry,
        targetAudience: profile.targetAudience,
        valueProposition: profile.valueProposition,
        keyProducts: profile.keyProducts,
        suggestedSegments: profile.suggestedSegments,
        crawlStatus: "completed",
        lastCrawledAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(userBusinessProfiles.userId, userId));
    
    return {
      success: true,
      profile: await getBusinessProfile(userId),
    };
  } catch (error: any) {
    await db
      .update(userBusinessProfiles)
      .set({
        crawlStatus: "failed",
        updatedAt: new Date(),
      })
      .where(eq(userBusinessProfiles.userId, userId));
    
    throw error;
  }
}

export async function getBusinessProfile(userId: number) {
  const [profile] = await db
    .select()
    .from(userBusinessProfiles)
    .where(eq(userBusinessProfiles.userId, userId))
    .limit(1);
  
  return profile || null;
}

export async function updateBusinessProfile(userId: number, updates: Partial<{
  websiteUrl: string;
  currentGoal: string;
  suggestedSegments: SuggestedSegment[];
}>) {
  const existing = await getBusinessProfile(userId);
  
  if (existing) {
    await db
      .update(userBusinessProfiles)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(userBusinessProfiles.userId, userId));
  } else {
    await db
      .insert(userBusinessProfiles)
      .values({
        userId,
        ...updates,
      });
  }
  
  return getBusinessProfile(userId);
}

export async function updateSegmentSelection(userId: number, segmentId: string, isSelected: boolean) {
  const profile = await getBusinessProfile(userId);
  
  if (!profile || !profile.suggestedSegments) {
    throw new Error("No business profile found");
  }
  
  const existingSegments = profile.suggestedSegments as SuggestedSegment[];
  const segmentExists = existingSegments.some(seg => seg.id === segmentId);
  
  if (!segmentExists) {
    throw new Error(`Segment with ID ${segmentId} not found`);
  }
  
  const segments = existingSegments.map(seg => 
    seg.id === segmentId ? { ...seg, isSelected } : seg
  );
  
  await db
    .update(userBusinessProfiles)
    .set({
      suggestedSegments: segments,
      updatedAt: new Date(),
    })
    .where(eq(userBusinessProfiles.userId, userId));
  
  return getBusinessProfile(userId);
}
