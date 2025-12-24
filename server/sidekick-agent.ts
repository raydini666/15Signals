import { GoogleGenAI, Type } from "@google/genai";
import { getOwnLinkedInProfile, listLinkedinAccounts, getMyLinkedInPosts } from "./unipile";
import { db } from "./db";
import { authorityDnaSuggestions, targetProfileExamples, profileCompletenessScores } from "@shared/schema";
import { eq } from "drizzle-orm";

const client = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const fetchLinkedInProfileTool = {
  name: "fetch_linkedin_profile",
  description: "Fetches the user's LinkedIn profile data including name, headline, bio, picture, experience, and recent posts. Use this to understand who the user is professionally.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      accountId: {
        type: Type.STRING,
        description: "The LinkedIn account ID to fetch",
      },
    },
    required: ["accountId"],
  },
};

const scoreProfileCompletenessTool = {
  name: "score_profile_completeness",
  description: "Analyzes a LinkedIn profile and scores its completeness (0-100). Checks for profile picture, headline, bio/about, experience, education, skills. Returns the score and recommendations for improvement.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      profileData: {
        type: Type.OBJECT,
        description: "The LinkedIn profile data to score",
        properties: {
          name: { type: Type.STRING },
          headline: { type: Type.STRING },
          bio: { type: Type.STRING },
          pictureUrl: { type: Type.STRING },
          experience: { type: Type.ARRAY, items: { type: Type.STRING } },
          education: { type: Type.ARRAY, items: { type: Type.STRING } },
          skills: { type: Type.ARRAY, items: { type: Type.STRING } },
          postCount: { type: Type.NUMBER },
          connectionCount: { type: Type.NUMBER },
        },
      },
    },
    required: ["profileData"],
  },
};

const fetchWebsiteTool = {
  name: "fetch_website",
  description: "Fetches and analyzes a website URL to extract business information like company name, value proposition, target audience, and services. Use this when the user provides their company website.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      url: {
        type: Type.STRING,
        description: "The website URL to analyze",
      },
    },
    required: ["url"],
  },
};

const analyzeTargetProfileTool = {
  name: "analyze_target_profile",
  description: "Analyzes a LinkedIn profile URL to understand a potential target audience member. Extracts their role, company, industry, and how they might be a good fit as a target customer.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      linkedinUrl: {
        type: Type.STRING,
        description: "The LinkedIn profile URL to analyze",
      },
    },
    required: ["linkedinUrl"],
  },
};

const saveDnaSuggestionTool = {
  name: "save_dna_suggestion",
  description: "Saves a suggestion for an Authority DNA field. The user can later accept or dismiss it.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      field: {
        type: Type.STRING,
        description: "The DNA field: personaTitle, voiceSignature, authorityPillars, antiPersona, targetAudience, businessName, valueProposition",
      },
      value: {
        type: Type.STRING,
        description: "The suggested value for this field",
      },
      source: {
        type: Type.STRING,
        description: "Where this suggestion came from: linkedin, website, web_research, deep_research",
      },
      confidence: {
        type: Type.NUMBER,
        description: "Confidence score 0-100 for this suggestion",
      },
    },
    required: ["field", "value", "source", "confidence"],
  },
};

const tools = [
  fetchLinkedInProfileTool,
  scoreProfileCompletenessTool,
  fetchWebsiteTool,
  analyzeTargetProfileTool,
  saveDnaSuggestionTool,
];

async function executeToolCall(
  toolName: string,
  args: Record<string, unknown>,
  userId: number
): Promise<unknown> {
  switch (toolName) {
    case "fetch_linkedin_profile": {
      const accountId = args.accountId as string;
      try {
        const profile = await getOwnLinkedInProfile(accountId);
        const postsResult = await getMyLinkedInPosts(accountId, 10);
        const posts = postsResult?.items || [];
        return {
          success: true,
          profile: {
            name: profile.name,
            headline: profile.headline,
            bio: profile.about || profile.summary,
            pictureUrl: profile.profile_picture_url,
            location: profile.location,
            industry: profile.industry,
            experience: profile.experiences?.map((e: { title: string; company: string }) => `${e.title} at ${e.company}`) || [],
            education: profile.educations?.map((e: { school: string; degree: string }) => `${e.degree} at ${e.school}`) || [],
            skills: profile.skills || [],
            connectionCount: profile.connections_count,
          },
          recentPosts: posts.map((p: { text: string; reactions_count: number; comments_count: number }) => ({
            text: p.text?.substring(0, 500),
            reactions: p.reactions_count,
            comments: p.comments_count,
          })),
        };
      } catch (error) {
        return { success: false, error: String(error) };
      }
    }

    case "score_profile_completeness": {
      const profileData = args.profileData as {
        name?: string;
        headline?: string;
        bio?: string;
        pictureUrl?: string;
        experience?: string[];
        education?: string[];
        skills?: string[];
        postCount?: number;
        connectionCount?: number;
      };
      
      let score = 0;
      const recommendations: string[] = [];
      
      const hasPicture = !!profileData.pictureUrl;
      const hasHeadline = !!profileData.headline && profileData.headline.length > 10;
      const hasBio = !!profileData.bio && profileData.bio.length > 50;
      const hasExperience = (profileData.experience?.length || 0) > 0;
      const hasEducation = (profileData.education?.length || 0) > 0;
      const hasSkills = (profileData.skills?.length || 0) > 0;
      
      if (hasPicture) score += 20; else recommendations.push("Add a professional profile picture");
      if (hasHeadline) score += 20; else recommendations.push("Write a compelling headline that shows your expertise");
      if (hasBio) score += 25; else recommendations.push("Write an About section that tells your story");
      if (hasExperience) score += 15; else recommendations.push("Add your work experience");
      if (hasEducation) score += 10; else recommendations.push("Add your education");
      if (hasSkills) score += 10; else recommendations.push("Add relevant skills");
      
      const existing = await db.select().from(profileCompletenessScores).where(eq(profileCompletenessScores.userId, userId)).limit(1);
      
      if (existing.length > 0) {
        await db.update(profileCompletenessScores)
          .set({
            overallScore: score,
            hasPicture,
            hasHeadline,
            hasBio,
            hasExperience,
            hasEducation,
            hasSkills,
            postCount: profileData.postCount || 0,
            connectionCount: profileData.connectionCount || 0,
            recommendations,
            lastCheckedAt: new Date(),
          })
          .where(eq(profileCompletenessScores.userId, userId));
      } else {
        await db.insert(profileCompletenessScores).values({
          userId,
          overallScore: score,
          hasPicture,
          hasHeadline,
          hasBio,
          hasExperience,
          hasEducation,
          hasSkills,
          postCount: profileData.postCount || 0,
          connectionCount: profileData.connectionCount || 0,
          recommendations,
        });
      }
      
      return { score, recommendations, hasPicture, hasHeadline, hasBio, hasExperience };
    }

    case "fetch_website": {
      const url = args.url as string;
      try {
        const jinaUrl = `https://r.jina.ai/${url}`;
        const response = await fetch(jinaUrl, {
          headers: {
            Authorization: `Bearer ${process.env.JINA_API_KEY}`,
            Accept: "text/markdown",
          },
        });
        
        if (!response.ok) {
          return { success: false, error: "Failed to fetch website" };
        }
        
        const content = await response.text();
        return {
          success: true,
          url,
          content: content.substring(0, 8000),
        };
      } catch (error) {
        return { success: false, error: String(error) };
      }
    }

    case "analyze_target_profile": {
      const linkedinUrl = args.linkedinUrl as string;
      try {
        const accounts = await listLinkedinAccounts();
        if (!accounts.length) {
          return { success: false, error: "No LinkedIn account connected" };
        }
        
        await db.insert(targetProfileExamples).values({
          userId,
          linkedinUrl,
          analysisStatus: "pending",
        });
        
        return {
          success: true,
          message: "Target profile queued for analysis",
          linkedinUrl,
        };
      } catch (error) {
        return { success: false, error: String(error) };
      }
    }

    case "save_dna_suggestion": {
      const { field, value, source, confidence } = args as {
        field: string;
        value: string;
        source: string;
        confidence: number;
      };
      
      try {
        await db.insert(authorityDnaSuggestions).values({
          userId,
          field,
          value,
          source,
          confidence,
          status: "proposed",
        });
        return { success: true, field, value };
      } catch (error) {
        return { success: false, error: String(error) };
      }
    }

    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}

export interface SmartOnboardingResult {
  success: boolean;
  profileScore?: number;
  suggestions: Array<{
    field: string;
    value: string;
    source: string;
    confidence: number;
  }>;
  message?: string;
  error?: string;
}

export async function runSmartOnboarding(
  userId: number,
  linkedinAccountId: string,
  websiteUrl?: string
): Promise<SmartOnboardingResult> {
  const suggestions: SmartOnboardingResult["suggestions"] = [];
  
  const systemPrompt = `You are the Sidekick - an AI assistant helping users build their professional Authority DNA for LinkedIn thought leadership.

Your goal is to analyze the user's LinkedIn profile and website (if provided) to extract their professional identity and create suggestions for their Authority DNA.

Authority DNA consists of:
1. Persona Title - A catchy title that encapsulates their professional identity (e.g., "The Revenue Architect", "The SaaS Growth Strategist")
2. Authority Pillars - 3-5 core topics they're an expert in
3. Voice Signature - Their communication style and tone
4. Anti-Persona - Who they're NOT for, what they avoid
5. Target Audience - Their ideal client profile
6. Value Proposition - What unique value they provide

STEPS:
1. First, fetch their LinkedIn profile to understand who they are
2. Score their profile completeness and note any gaps
3. If a website URL is provided, fetch and analyze it
4. Based on all the data, create suggestions for each Authority DNA field
5. Save each suggestion using the save_dna_suggestion tool

Be specific and actionable in your suggestions. Use real data from their profile and website.`;

  let userMessage = `Please analyze my professional profile and help me build my Authority DNA.

My LinkedIn Account ID: ${linkedinAccountId}`;

  if (websiteUrl) {
    userMessage += `\nMy website: ${websiteUrl}`;
  }

  try {
    let interactionId: string | undefined;
    let continueLoop = true;
    let iterations = 0;
    const maxIterations = 10;

    while (continueLoop && iterations < maxIterations) {
      iterations++;
      
      const createParams = {
        model: "gemini-2.5-flash",
        config: {
          systemInstruction: systemPrompt,
          tools: [{ functionDeclarations: tools }],
        },
        previousInteractionId: interactionId,
        input: iterations === 1 ? userMessage : "",
      };
      
      const response = await client.interactions.create(createParams as unknown as Parameters<typeof client.interactions.create>[0]) as unknown as { id?: string; outputs?: Array<{ functionCalls?: Array<{ name?: string; args?: unknown }>, text?: string }> };

      interactionId = response.id;

      const outputs = response.outputs || [];
      let hasToolCalls = false;

      for (const output of outputs) {
        if (output.functionCalls && output.functionCalls.length > 0) {
          hasToolCalls = true;
          const toolResults: Array<{ name: string; response: unknown }> = [];

          for (const call of output.functionCalls) {
            const result = await executeToolCall(call.name || "", call.args as Record<string, unknown> || {}, userId);
            toolResults.push({
              name: call.name || "",
              response: result,
            });

            if (call.name === "save_dna_suggestion" && (result as { success: boolean }).success) {
              const args = call.args as { field: string; value: string; source: string; confidence: number };
              suggestions.push({
                field: args.field,
                value: args.value,
                source: args.source,
                confidence: args.confidence,
              });
            }

            if (call.name === "score_profile_completeness") {
              const scoreResult = result as { score?: number };
              if (scoreResult.score !== undefined) {
                suggestions.push({
                  field: "_profileScore",
                  value: String(scoreResult.score),
                  source: "linkedin",
                  confidence: 100,
                });
              }
            }
          }

          const functionResponseParams = {
            model: "gemini-2.5-flash",
            config: {
              systemInstruction: systemPrompt,
              tools: [{ functionDeclarations: tools }],
            },
            previousInteractionId: interactionId,
            input: toolResults.map(tr => ({
              functionResponse: {
                name: tr.name,
                response: tr.response,
              },
            })),
          };
          
          const functionResponse = await client.interactions.create(functionResponseParams as unknown as Parameters<typeof client.interactions.create>[0]) as unknown as { id?: string; outputs?: Array<{ functionCalls?: Array<{ name?: string; args?: unknown }>, text?: string }> };
          
          interactionId = functionResponse.id;
          
          const functionOutputs = functionResponse.outputs || [];
          for (const funcOutput of functionOutputs) {
            if (funcOutput.functionCalls && funcOutput.functionCalls.length > 0) {
              for (const call of funcOutput.functionCalls) {
                const result = await executeToolCall(call.name || "", call.args as Record<string, unknown> || {}, userId);
                
                if (call.name === "save_dna_suggestion" && (result as { success: boolean }).success) {
                  const args = call.args as { field: string; value: string; source: string; confidence: number };
                  suggestions.push({
                    field: args.field,
                    value: args.value,
                    source: args.source,
                    confidence: args.confidence,
                  });
                }
              }
            }
          }
        }
      }

      if (!hasToolCalls) {
        continueLoop = false;
      }
    }

    const profileScoreSuggestion = suggestions.find(s => s.field === "_profileScore");
    const profileScore = profileScoreSuggestion ? parseInt(profileScoreSuggestion.value) : undefined;
    
    return {
      success: true,
      profileScore,
      suggestions: suggestions.filter(s => !s.field.startsWith("_")),
      message: "Authority DNA analysis complete",
    };
  } catch (error) {
    console.error("Smart onboarding error:", error);
    return {
      success: false,
      suggestions: [],
      error: String(error),
    };
  }
}

export async function runDeepResearch(
  userId: number,
  query: string
): Promise<{ success: boolean; findings?: string; error?: string }> {
  try {
    const response = await client.interactions.create({
      agent: "deep-research",
      input: query,
    } as unknown as Parameters<typeof client.interactions.create>[0]) as unknown as { outputs?: Array<{ text?: string }> };

    const outputs = response.outputs || [];
    const textOutput = outputs.find(o => o.text);
    
    return {
      success: true,
      findings: textOutput?.text || "No findings",
    };
  } catch (error) {
    console.error("Deep research error:", error);
    return {
      success: false,
      error: String(error),
    };
  }
}
