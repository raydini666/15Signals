interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  platform: string;
  authorName?: string;
  publishedDate?: string;
}

async function httpFetch(url: string, options?: { headers?: Record<string, string> }): Promise<Response> {
  const globalFetch = globalThis.fetch || (await import('node-fetch')).default;
  return globalFetch(url, options as any) as Promise<Response>;
}

async function fetchJinaSearch(query: string): Promise<SearchResult[]> {
  const jinaApiKey = process.env.JINA_API_KEY;
  const searchUrl = `https://s.jina.ai/${encodeURIComponent(query)}`;
  
  const headers: Record<string, string> = {
    "Accept": "application/json",
  };
  
  if (jinaApiKey) {
    headers["Authorization"] = `Bearer ${jinaApiKey}`;
  }

  try {
    const response = await httpFetch(searchUrl, { headers });
    if (!response.ok) {
      console.error("Jina search failed:", response.status);
      return [];
    }
    
    const data = await response.json();
    
    if (!data.data || !Array.isArray(data.data)) {
      return [];
    }

    return data.data.map((item: any) => ({
      title: item.title || "",
      url: item.url || "",
      snippet: item.description || item.content?.slice(0, 300) || "",
      platform: detectPlatform(item.url || ""),
      publishedDate: item.publishedTime,
    }));
  } catch (error) {
    console.error("Jina search error:", error);
    return [];
  }
}

function detectPlatform(url: string): string {
  if (url.includes("reddit.com")) return "reddit";
  if (url.includes("quora.com")) return "quora";
  if (url.includes("linkedin.com")) return "linkedin";
  if (url.includes("twitter.com") || url.includes("x.com")) return "twitter";
  return "web";
}

function buildBooleanQuery(topic: string, platform: "reddit" | "quora" | "web"): string {
  const cleanTopic = topic.trim();
  
  switch (platform) {
    case "reddit":
      return `site:reddit.com "${cleanTopic}" (discussion OR advice OR help OR question)`;
    case "quora":
      return `site:quora.com "${cleanTopic}" (how OR why OR what OR best)`;
    case "web":
      return `"${cleanTopic}" (guide OR tips OR strategy OR insights)`;
    default:
      return cleanTopic;
  }
}

export async function searchReddit(topic: string, limit: number = 10): Promise<SearchResult[]> {
  const query = buildBooleanQuery(topic, "reddit");
  const results = await fetchJinaSearch(query);
  return results
    .filter(r => r.platform === "reddit")
    .slice(0, limit);
}

export async function searchQuora(topic: string, limit: number = 10): Promise<SearchResult[]> {
  const query = buildBooleanQuery(topic, "quora");
  const results = await fetchJinaSearch(query);
  return results
    .filter(r => r.platform === "quora")
    .slice(0, limit);
}

export async function searchWeb(topic: string, limit: number = 10): Promise<SearchResult[]> {
  const query = buildBooleanQuery(topic, "web");
  const results = await fetchJinaSearch(query);
  return results.slice(0, limit);
}

export async function searchAllPlatforms(
  topic: string,
  options?: {
    includeReddit?: boolean;
    includeQuora?: boolean;
    includeWeb?: boolean;
    limitPerPlatform?: number;
  }
): Promise<{
  reddit: SearchResult[];
  quora: SearchResult[];
  web: SearchResult[];
}> {
  const {
    includeReddit = true,
    includeQuora = true,
    includeWeb = true,
    limitPerPlatform = 5,
  } = options || {};

  const searches: Promise<SearchResult[]>[] = [];
  const platformMap: string[] = [];

  if (includeReddit) {
    searches.push(searchReddit(topic, limitPerPlatform));
    platformMap.push("reddit");
  }
  if (includeQuora) {
    searches.push(searchQuora(topic, limitPerPlatform));
    platformMap.push("quora");
  }
  if (includeWeb) {
    searches.push(searchWeb(topic, limitPerPlatform));
    platformMap.push("web");
  }

  const results = await Promise.all(searches);

  const output: { reddit: SearchResult[]; quora: SearchResult[]; web: SearchResult[] } = {
    reddit: [],
    quora: [],
    web: [],
  };

  platformMap.forEach((platform, idx) => {
    output[platform as keyof typeof output] = results[idx];
  });

  return output;
}

export async function findEngagementOpportunities(
  topics: string[],
  limit: number = 20
): Promise<SearchResult[]> {
  const allResults: SearchResult[] = [];
  
  for (const topic of topics.slice(0, 3)) {
    const platformResults = await searchAllPlatforms(topic, {
      includeReddit: true,
      includeQuora: true,
      includeWeb: false,
      limitPerPlatform: Math.ceil(limit / topics.length / 2),
    });
    
    allResults.push(...platformResults.reddit, ...platformResults.quora);
  }

  return allResults.slice(0, limit);
}
