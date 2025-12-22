import { db } from "./db";
import { sidekickOnboardingSessions, userBusinessProfiles, userOnboardingProgress, ONBOARDING_QUESTIONS } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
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

interface ExtractedProfile {
  businessName: string;
  businessDescription: string;
  industry: string;
  targetAudience: string;
  valueProposition: string;
  signatureTopics: string[];
  communicationStyle: string;
  successStory: string;
  suggestedSegments: SuggestedSegment[];
}

interface SuggestedSegment {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  relevanceScore: number;
  isSelected: boolean;
}

export async function startOnboardingSession(userId: number) {
  const existingSession = await db
    .select()
    .from(sidekickOnboardingSessions)
    .where(eq(sidekickOnboardingSessions.userId, userId))
    .orderBy(desc(sidekickOnboardingSessions.createdAt))
    .limit(1);

  if (existingSession.length > 0 && existingSession[0].status === "in_progress") {
    return existingSession[0];
  }

  const [newSession] = await db
    .insert(sidekickOnboardingSessions)
    .values({
      userId,
      status: "in_progress",
      currentStep: 0,
      answers: [],
    })
    .returning();

  return newSession;
}

export async function getOnboardingSession(userId: number) {
  const sessions = await db
    .select()
    .from(sidekickOnboardingSessions)
    .where(eq(sidekickOnboardingSessions.userId, userId))
    .orderBy(desc(sidekickOnboardingSessions.createdAt))
    .limit(1);

  return sessions[0] || null;
}

export async function submitOnboardingAnswer(userId: number, questionId: string, answer: string) {
  const session = await getOnboardingSession(userId);

  if (!session || session.status !== "in_progress") {
    throw new Error("No active onboarding session");
  }

  const currentAnswers = (session.answers as OnboardingAnswer[]) || [];
  const existingIndex = currentAnswers.findIndex(a => a.questionId === questionId);

  let updatedAnswers: OnboardingAnswer[];
  if (existingIndex >= 0) {
    updatedAnswers = [...currentAnswers];
    updatedAnswers[existingIndex] = { questionId, answer };
  } else {
    updatedAnswers = [...currentAnswers, { questionId, answer }];
  }

  const nextStep = Math.min(session.currentStep + 1, ONBOARDING_QUESTIONS.length);

  const [updated] = await db
    .update(sidekickOnboardingSessions)
    .set({
      answers: updatedAnswers,
      currentStep: nextStep,
    })
    .where(eq(sidekickOnboardingSessions.id, session.id))
    .returning();

  return {
    session: updated,
    isComplete: nextStep >= ONBOARDING_QUESTIONS.length,
    nextQuestion: nextStep < ONBOARDING_QUESTIONS.length ? ONBOARDING_QUESTIONS[nextStep] : null,
  };
}

export async function completeOnboarding(userId: number, currentGoal: string = "build_authority") {
  const session = await getOnboardingSession(userId);

  if (!session) {
    throw new Error("No onboarding session found");
  }

  const answers = session.answers as OnboardingAnswer[];
  
  if (answers.length < ONBOARDING_QUESTIONS.length - 1) {
    throw new Error("Please answer at least 5 questions before completing");
  }

  const extractedProfile = await analyzeOnboardingAnswers(answers, currentGoal);

  await db
    .update(sidekickOnboardingSessions)
    .set({
      status: "completed",
      extractedProfile,
      completedAt: new Date(),
    })
    .where(eq(sidekickOnboardingSessions.id, session.id));

  await db
    .insert(userBusinessProfiles)
    .values({
      userId,
      businessName: extractedProfile.businessName,
      businessDescription: extractedProfile.businessDescription,
      industry: extractedProfile.industry,
      targetAudience: extractedProfile.targetAudience,
      valueProposition: extractedProfile.valueProposition,
      signatureTopics: extractedProfile.signatureTopics,
      communicationStyle: extractedProfile.communicationStyle,
      successStory: extractedProfile.successStory,
      suggestedSegments: extractedProfile.suggestedSegments,
      currentGoal,
      icpSource: "onboarding",
      crawlStatus: "completed",
    })
    .onConflictDoUpdate({
      target: userBusinessProfiles.userId,
      set: {
        businessName: extractedProfile.businessName,
        businessDescription: extractedProfile.businessDescription,
        industry: extractedProfile.industry,
        targetAudience: extractedProfile.targetAudience,
        valueProposition: extractedProfile.valueProposition,
        signatureTopics: extractedProfile.signatureTopics,
        communicationStyle: extractedProfile.communicationStyle,
        successStory: extractedProfile.successStory,
        suggestedSegments: extractedProfile.suggestedSegments,
        currentGoal,
        icpSource: "onboarding",
        crawlStatus: "completed",
        updatedAt: new Date(),
      },
    });

  // Auto-mark the complete_icp step as complete
  await markIcpStepComplete(userId);

  return extractedProfile;
}

async function markIcpStepComplete(userId: number) {
  try {
    await db
      .insert(userOnboardingProgress)
      .values({
        userId,
        icpCompletedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userOnboardingProgress.userId,
        set: {
          icpCompletedAt: new Date(),
          updatedAt: new Date(),
        },
      });
  } catch (error) {
    console.error("Failed to mark ICP step complete:", error);
  }
}

async function analyzeOnboardingAnswers(answers: OnboardingAnswer[], currentGoal: string): Promise<ExtractedProfile> {
  const openai = getOpenAI();
  
  if (!openai) {
    throw new Error("OpenAI API is not configured");
  }

  const answersText = answers.map(a => {
    const q = ONBOARDING_QUESTIONS.find(q => q.id === a.questionId);
    return `Q: ${q?.question || a.questionId}\nA: ${a.answer}`;
  }).join("\n\n");

  const goalDescriptions: Record<string, string> = {
    build_authority: "establishing expertise and credibility in their field",
    generate_leads: "attracting potential customers and generating business opportunities",
    grow_network: "expanding professional connections and relationships",
    thought_leadership: "shaping industry conversations and influencing trends",
  };

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are an expert at analyzing business profiles for LinkedIn thought leadership and personal branding. 
Based on the user's answers, extract a comprehensive business profile.

The user's current goal is: ${goalDescriptions[currentGoal] || "building authority"}

Return a JSON object with:
{
  "businessName": "Name of their business or personal brand",
  "businessDescription": "2-3 sentence description of what they do",
  "industry": "Primary industry/sector",
  "targetAudience": "Detailed description of their ideal clients",
  "valueProposition": "What makes them unique and valuable",
  "signatureTopics": ["topic1", "topic2", ...], // 3-5 core topics they should focus on
  "communicationStyle": "Brief description of their preferred style",
  "successStory": "Summarized version of their success story",
  "suggestedSegments": [
    {
      "id": "segment-1",
      "name": "Segment Name",
      "description": "Who this segment is",
      "keywords": ["keyword1", "keyword2", ...], // 4-6 keywords for finding relevant content
      "relevanceScore": 85, // 0-100 based on alignment with their goal
      "isSelected": true // true for top 3 segments
    }
  ] // Generate 4-6 audience segments based on their ICP
}

Make segments actionable - each should represent a distinct group they could engage with on LinkedIn.`
      },
      {
        role: "user",
        content: `Here are my answers about my business:\n\n${answersText}`
      }
    ],
    temperature: 0.3,
    max_tokens: 2000,
  });

  const responseText = response.choices[0]?.message?.content || "";

  try {
    const cleanedJson = responseText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(cleanedJson);

    const validatedProfile: ExtractedProfile = {
      businessName: parsed.businessName || "Your Business",
      businessDescription: parsed.businessDescription || "",
      industry: parsed.industry || "Professional Services",
      targetAudience: parsed.targetAudience || "",
      valueProposition: parsed.valueProposition || "",
      signatureTopics: Array.isArray(parsed.signatureTopics) ? parsed.signatureTopics : [],
      communicationStyle: parsed.communicationStyle || "",
      successStory: parsed.successStory || "",
      suggestedSegments: Array.isArray(parsed.suggestedSegments)
        ? parsed.suggestedSegments.map((seg: any, idx: number) => ({
            id: seg.id || `segment-${idx + 1}`,
            name: seg.name || "Unnamed Segment",
            description: seg.description || "",
            keywords: Array.isArray(seg.keywords) ? seg.keywords : [],
            relevanceScore: typeof seg.relevanceScore === "number" ? seg.relevanceScore : 50,
            isSelected: typeof seg.isSelected === "boolean" ? seg.isSelected : idx < 3,
          }))
        : [],
    };

    return validatedProfile;
  } catch (error) {
    console.error("Failed to parse onboarding AI response:", responseText, error);
    throw new Error("Failed to analyze your answers. Please try again.");
  }
}

export async function resetOnboarding(userId: number) {
  await db
    .update(sidekickOnboardingSessions)
    .set({ status: "abandoned" })
    .where(eq(sidekickOnboardingSessions.userId, userId));

  return startOnboardingSession(userId);
}

export async function editOnboardingAnswer(userId: number, questionId: string, answer: string) {
  const session = await getOnboardingSession(userId);

  if (!session || session.status !== "in_progress") {
    throw new Error("No active onboarding session");
  }

  const currentAnswers = (session.answers as OnboardingAnswer[]) || [];
  const questionIndex = ONBOARDING_QUESTIONS.findIndex(q => q.id === questionId);
  
  if (questionIndex === -1) {
    throw new Error("Invalid question ID");
  }

  const updatedAnswers = currentAnswers
    .filter(a => {
      const aIndex = ONBOARDING_QUESTIONS.findIndex(q => q.id === a.questionId);
      return aIndex < questionIndex;
    });
  
  updatedAnswers.push({ questionId, answer });

  const nextStep = questionIndex + 1;

  const [updated] = await db
    .update(sidekickOnboardingSessions)
    .set({
      answers: updatedAnswers,
      currentStep: nextStep,
    })
    .where(eq(sidekickOnboardingSessions.id, session.id))
    .returning();

  return {
    session: updated,
    isComplete: nextStep >= ONBOARDING_QUESTIONS.length,
    nextQuestion: nextStep < ONBOARDING_QUESTIONS.length ? ONBOARDING_QUESTIONS[nextStep] : null,
  };
}
