import { db } from "./db";
import { userBusinessProfiles, sidekickOnboardingSessions, ONBOARDING_QUESTIONS } from "@shared/schema";
import { eq } from "drizzle-orm";
import OpenAI from "openai";

function getOpenAI(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY || process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  if (!apiKey) {
    console.warn("No OpenAI API key configured");
    return null;
  }
  return new OpenAI({ apiKey });
}

interface OnboardingAnswer {
  questionId: string;
  answer: string;
}

interface ContentSuggestion {
  pillar: string;
  headline: string;
  angle: string;
}

interface BakedIdentity {
  personaTitle: string;
  authorityPillars: string[];
  voiceSignature: string[];
  antiPersona: string;
  suggestedContentTopics: ContentSuggestion[];
}

interface BakingStatus {
  status: "pending" | "baking" | "completed" | "failed";
  progress: number;
  message: string;
  identity?: BakedIdentity;
}

export async function getBakingStatus(userId: number): Promise<BakingStatus> {
  const profile = await db
    .select()
    .from(userBusinessProfiles)
    .where(eq(userBusinessProfiles.userId, userId))
    .limit(1);

  if (!profile.length) {
    return { status: "pending", progress: 0, message: "No profile found" };
  }

  const p = profile[0];
  
  switch (p.bakingStatus) {
    case "completed":
      return {
        status: "completed",
        progress: 100,
        message: "Your identity is ready!",
        identity: {
          personaTitle: p.personaTitle || "",
          authorityPillars: (p.authorityPillars as string[]) || [],
          voiceSignature: (p.voiceSignature as string[]) || [],
          antiPersona: p.antiPersona || "",
          suggestedContentTopics: (p.suggestedContentTopics as ContentSuggestion[]) || [],
        },
      };
    case "baking":
      return { status: "baking", progress: 50, message: "Crafting your strategic persona..." };
    case "failed":
      return { status: "failed", progress: 0, message: "Failed to generate identity. Please try again." };
    default:
      return { status: "pending", progress: 0, message: "Ready to bake your identity" };
  }
}

export async function startIdentityBaking(userId: number): Promise<{ success: boolean; error?: string }> {
  const openai = getOpenAI();
  if (!openai) {
    return { success: false, error: "OpenAI API is not configured" };
  }

  const profile = await db
    .select()
    .from(userBusinessProfiles)
    .where(eq(userBusinessProfiles.userId, userId))
    .limit(1);

  if (!profile.length) {
    return { success: false, error: "No business profile found" };
  }

  const session = await db
    .select()
    .from(sidekickOnboardingSessions)
    .where(eq(sidekickOnboardingSessions.userId, userId))
    .limit(1);

  await db
    .update(userBusinessProfiles)
    .set({ bakingStatus: "baking", updatedAt: new Date() })
    .where(eq(userBusinessProfiles.userId, userId));

  try {
    const answers = (session[0]?.answers as OnboardingAnswer[]) || [];
    const p = profile[0];

    const context = buildBakingContext(p, answers);
    const identity = await generateIdentity(openai, context, p.currentGoal || "build_authority");

    await db
      .update(userBusinessProfiles)
      .set({
        personaTitle: identity.personaTitle,
        authorityPillars: identity.authorityPillars,
        voiceSignature: identity.voiceSignature,
        antiPersona: identity.antiPersona,
        suggestedContentTopics: identity.suggestedContentTopics,
        bakingStatus: "completed",
        bakedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(userBusinessProfiles.userId, userId));

    return { success: true };
  } catch (error) {
    console.error("Identity baking failed:", error);
    
    await db
      .update(userBusinessProfiles)
      .set({ bakingStatus: "failed", updatedAt: new Date() })
      .where(eq(userBusinessProfiles.userId, userId));

    return { success: false, error: "Failed to generate identity" };
  }
}

function buildBakingContext(profile: any, answers: OnboardingAnswer[]): string {
  const parts: string[] = [];

  if (profile.businessName) {
    parts.push(`Business Name: ${profile.businessName}`);
  }
  if (profile.businessDescription) {
    parts.push(`Description: ${profile.businessDescription}`);
  }
  if (profile.industry) {
    parts.push(`Industry: ${profile.industry}`);
  }
  if (profile.targetAudience) {
    parts.push(`Target Audience: ${profile.targetAudience}`);
  }
  if (profile.valueProposition) {
    parts.push(`Value Proposition: ${profile.valueProposition}`);
  }
  if (profile.signatureTopics?.length) {
    parts.push(`Signature Topics: ${profile.signatureTopics.join(", ")}`);
  }
  if (profile.communicationStyle) {
    parts.push(`Communication Style: ${profile.communicationStyle}`);
  }
  if (profile.successStory) {
    parts.push(`Success Story: ${profile.successStory}`);
  }

  if (answers.length > 0) {
    parts.push("\n--- Onboarding Answers ---");
    answers.forEach((a) => {
      const q = ONBOARDING_QUESTIONS.find((q) => q.id === a.questionId);
      if (q && a.answer) {
        parts.push(`Q: ${q.question}\nA: ${a.answer}`);
      }
    });
  }

  return parts.join("\n\n");
}

async function generateIdentity(
  openai: OpenAI,
  context: string,
  currentGoal: string
): Promise<BakedIdentity> {
  const goalDescriptions: Record<string, string> = {
    build_authority: "establishing themselves as a recognized expert and thought leader",
    generate_leads: "attracting qualified prospects and generating business opportunities",
    grow_network: "expanding their professional network with high-value connections",
    thought_leadership: "shaping industry conversations and influencing market trends",
  };

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are an expert personal branding strategist who creates memorable professional personas for LinkedIn thought leadership.

Your task is to analyze a professional's background and create:
1. A PERSONA TITLE - A catchy, memorable title that captures their unique expertise and positioning. Examples:
   - "The GTM Architect" (for someone who builds go-to-market strategies)
   - "The Fractional CMO for Climate-Tech" (for a niche marketing expert)
   - "The Sales Hiring Whisperer" (for someone who excels at building sales teams)
   - "The Revenue Systems Engineer" (for someone who optimizes sales processes)
   The title should be distinctive, professional, and instantly communicate their value.

2. AUTHORITY PILLARS (3-5) - The core topics they should focus on to build authority. These should be:
   - Specific enough to differentiate them
   - Broad enough to create consistent content
   - Aligned with their expertise and target audience
   - Prioritized by relevance to their goal

3. VOICE SIGNATURE (4-6 rules) - Specific stylistic guidelines for their content. Examples:
   - "Opens with a contrarian take or surprising stat"
   - "Uses bullet points for clarity, never walls of text"
   - "Ends posts with a thought-provoking question"
   - "Shares real examples from client work (anonymized)"
   - "Direct and no-nonsense, avoids corporate jargon"
   - "Balances data with storytelling"

4. ANTI-PERSONA - A clear statement of who they are NOT for. This sharpens positioning. Examples:
   - "Not for solo freelancers or bootstrapped startups without budget"
   - "Not for enterprise companies seeking agency-style handholding"
   - "Not for marketers looking for quick hacks instead of systems"
   This helps them repel the wrong audience and attract the right one.

5. SUGGESTED CONTENT TOPICS (5-8) - Specific post ideas the user should create. For each, provide:
   - pillar: Which authority pillar this topic falls under
   - headline: A compelling headline for a LinkedIn post
   - angle: Brief description of the unique angle or hook

The user's current goal is: ${goalDescriptions[currentGoal] || "building authority"}

Return a JSON object:
{
  "personaTitle": "The [Title]",
  "authorityPillars": ["pillar1", "pillar2", "pillar3", "pillar4", "pillar5"],
  "voiceSignature": ["rule1", "rule2", "rule3", "rule4", "rule5", "rule6"],
  "antiPersona": "Not for [who they are not for]",
  "suggestedContentTopics": [
    {"pillar": "pillar1", "headline": "The one thing most founders get wrong about X", "angle": "Contrarian take based on experience"},
    {"pillar": "pillar2", "headline": "How I helped [client type] achieve [result]", "angle": "Case study with specific numbers"}
  ]
}

Be creative and specific. The persona should feel unique and memorable, not generic.`,
      },
      {
        role: "user",
        content: `Create a strategic persona based on this professional's profile:\n\n${context}`,
      },
    ],
    temperature: 0.7,
    max_tokens: 1000,
  });

  const responseText = response.choices[0]?.message?.content || "";

  try {
    const cleanedJson = responseText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(cleanedJson);

    return {
      personaTitle: parsed.personaTitle || "The Industry Expert",
      authorityPillars: Array.isArray(parsed.authorityPillars)
        ? parsed.authorityPillars.slice(0, 5)
        : [],
      voiceSignature: Array.isArray(parsed.voiceSignature)
        ? parsed.voiceSignature.slice(0, 6)
        : [],
      antiPersona: parsed.antiPersona || "",
      suggestedContentTopics: Array.isArray(parsed.suggestedContentTopics)
        ? parsed.suggestedContentTopics.slice(0, 8)
        : [],
    };
  } catch (error) {
    console.error("Failed to parse identity response:", responseText, error);
    throw new Error("Failed to parse AI response");
  }
}

export async function resetBaking(userId: number): Promise<void> {
  await db
    .update(userBusinessProfiles)
    .set({
      personaTitle: null,
      authorityPillars: [],
      voiceSignature: [],
      bakingStatus: "pending",
      bakedAt: null,
      updatedAt: new Date(),
    })
    .where(eq(userBusinessProfiles.userId, userId));
}
