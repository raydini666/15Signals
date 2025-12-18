import { PostHog } from "posthog-node";

const POSTHOG_API_KEY = process.env.VITE_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.VITE_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

let posthogClient: PostHog | null = null;

if (POSTHOG_API_KEY) {
  posthogClient = new PostHog(POSTHOG_API_KEY, {
    host: POSTHOG_HOST,
  });
  console.log("PostHog server-side client initialized");
}

export interface LLMGenerationEvent {
  distinctId: string;
  model: string;
  provider?: string;
  input?: string;
  output?: string;
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  latencyMs?: number;
  cost?: number;
  success?: boolean;
  error?: string;
  metadata?: Record<string, any>;
}

export function trackLLMGeneration(event: LLMGenerationEvent) {
  if (!posthogClient) return;

  posthogClient.capture({
    distinctId: event.distinctId,
    event: "$ai_generation",
    properties: {
      $ai_model: event.model,
      $ai_provider: event.provider || "openai",
      $ai_input: event.input,
      $ai_output: event.output,
      $ai_input_tokens: event.inputTokens,
      $ai_output_tokens: event.outputTokens,
      $ai_total_tokens: event.totalTokens,
      $ai_latency_ms: event.latencyMs,
      $ai_cost: event.cost,
      $ai_success: event.success ?? true,
      $ai_error: event.error,
      ...event.metadata,
    },
  });
}

export async function trackOpenAICall<T>(
  distinctId: string,
  model: string,
  input: string,
  callFn: () => Promise<T>,
  metadata?: Record<string, any>
): Promise<T> {
  const startTime = Date.now();
  
  try {
    const result = await callFn();
    const latencyMs = Date.now() - startTime;
    
    const usage = (result as any)?.usage;
    const output = (result as any)?.choices?.[0]?.message?.content;
    
    trackLLMGeneration({
      distinctId,
      model,
      provider: "openai",
      input: input.slice(0, 1000),
      output: output?.slice(0, 1000),
      inputTokens: usage?.prompt_tokens,
      outputTokens: usage?.completion_tokens,
      totalTokens: usage?.total_tokens,
      latencyMs,
      success: true,
      metadata,
    });
    
    return result;
  } catch (error: any) {
    const latencyMs = Date.now() - startTime;
    
    trackLLMGeneration({
      distinctId,
      model,
      provider: "openai",
      input: input.slice(0, 1000),
      latencyMs,
      success: false,
      error: error.message,
      metadata,
    });
    
    throw error;
  }
}

export function shutdownPostHog() {
  if (posthogClient) {
    posthogClient.shutdown();
  }
}

export { posthogClient };
