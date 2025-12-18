import OpenAI from "openai";
import { db } from "./db";
import { trendingContent, sidekickTopics } from "@shared/schema";
import { eq, desc, and, sql, inArray } from "drizzle-orm";
import { trackLLMGeneration } from "./posthog";

let openaiClient: OpenAI | null = null;

function getOpenAI(): OpenAI | null {
  if (openaiClient) return openaiClient;
  
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY;
  const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
  
  if (!apiKey) {
    console.log("OpenAI API key not configured, AI features will be disabled");
    return null;
  }
  
  openaiClient = new OpenAI({ apiKey, baseURL });
  return openaiClient;
}

interface WebSearchResult {
  title: string;
  url: string;
  content: string;
  publishedDate?: string;
  score?: number;
}

interface NewsletterResult {
  title: string;
  url: string;
  content: string;
  authorName?: string;
  publishedDate?: string;
  source: string;
}

interface TrendingItem {
  id?: number;
  source: string;
  sourceUrl: string | null;
  title: string | null;
  content: string;
  authorName: string | null;
  publishedAt: Date | null;
  topics: string[];
  relevanceScore: number;
  engagementScore: number;
  likes: number;
  comments: number;
  shares: number;
  velocity?: string;
  clusterId?: string;
}

export async function getUserTopics(userId: number): Promise<string[]> {
  const topics = await db.select()
    .from(sidekickTopics)
    .where(and(eq(sidekickTopics.userId, userId), eq(sidekickTopics.isActive, true)));
  
  const allKeywords: string[] = [];
  for (const topic of topics) {
    allKeywords.push(topic.name);
    if (topic.keywords && topic.keywords.length > 0) {
      allKeywords.push(...topic.keywords);
    }
  }
  
  return Array.from(new Set(allKeywords));
}

export async function searchWebWithTavily(
  query: string,
  options: { searchDepth?: string; maxResults?: number; includeNews?: boolean } = {}
): Promise<WebSearchResult[]> {
  const tavilyApiKey = process.env.TAVILY_API_KEY;
  if (!tavilyApiKey) {
    console.log("TAVILY_API_KEY not configured, skipping web search");
    return [];
  }

  try {
    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        api_key: tavilyApiKey,
        query,
        search_depth: options.searchDepth || "basic",
        max_results: options.maxResults || 10,
        include_domains: [],
        exclude_domains: [],
      }),
    });

    if (!response.ok) {
      console.error("Tavily API error:", response.status, await response.text());
      return [];
    }

    const data = await response.json();
    
    return (data.results || []).map((r: any) => ({
      title: r.title || "",
      url: r.url || "",
      content: r.content || r.snippet || "",
      publishedDate: r.published_date,
      score: r.score,
    }));
  } catch (error) {
    console.error("Tavily search error:", error);
    return [];
  }
}

export async function searchNewslettersWithApify(
  topics: string[]
): Promise<NewsletterResult[]> {
  const apifyToken = process.env.APIFY_API_TOKEN;
  if (!apifyToken) {
    console.log("APIFY_API_TOKEN not configured, skipping newsletter search");
    return [];
  }

  try {
    const searchQuery = topics.slice(0, 3).join(" ");
    
    const response = await fetch(
      `https://api.apify.com/v2/acts/jupri~substack-article-scraper/run-sync-get-dataset-items?token=${apifyToken}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          searchQuery,
          maxArticles: 15,
        }),
      }
    );

    if (!response.ok) {
      console.error("Apify newsletter error:", response.status, await response.text());
      return [];
    }

    const data = await response.json();
    
    return (data || []).map((article: any) => ({
      title: article.title || "",
      url: article.url || article.canonicalUrl || "",
      content: article.subtitle || article.description || article.excerpt || "",
      authorName: article.author?.name || article.authorName || "",
      publishedDate: article.publishedAt || article.date,
      source: "newsletter",
    }));
  } catch (error) {
    console.error("Newsletter search error:", error);
    return [];
  }
}

export async function searchRSSFeeds(
  topics: string[]
): Promise<NewsletterResult[]> {
  const apifyToken = process.env.APIFY_API_TOKEN;
  if (!apifyToken) {
    return [];
  }

  const rssFeeds = [
    "https://techcrunch.com/feed/",
    "https://www.producthunt.com/feed",
    "https://blog.ycombinator.com/rss",
    "https://a16z.com/feed/",
    "https://news.crunchbase.com/feed/",
    "https://www.saastr.com/feed/",
    "https://tomtunguz.com/feed/",
  ];

  try {
    const response = await fetch(
      `https://api.apify.com/v2/acts/drobnikj~rss-feed-scraper/run-sync-get-dataset-items?token=${apifyToken}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          urls: rssFeeds,
          maxItems: 30,
        }),
      }
    );

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    const topicLower = topics.map(t => t.toLowerCase());
    
    return (data || [])
      .filter((item: any) => {
        const text = `${item.title || ""} ${item.description || ""}`.toLowerCase();
        return topicLower.some(t => text.includes(t));
      })
      .map((item: any) => ({
        title: item.title || "",
        url: item.link || item.url || "",
        content: item.description || item.content || "",
        authorName: item.author || item.creator || "",
        publishedDate: item.pubDate || item.date,
        source: "rss",
      }));
  } catch (error) {
    console.error("RSS feed error:", error);
    return [];
  }
}

export async function clusterTopicsWithAI(
  items: TrendingItem[]
): Promise<TrendingItem[]> {
  if (items.length === 0) return items;
  
  const openai = getOpenAI();
  if (!openai) {
    console.log("OpenAI not available, skipping AI clustering");
    return items;
  }

  try {
    const itemSummaries = items.slice(0, 50).map((item, idx) => ({
      idx,
      title: item.title || item.content.slice(0, 100),
      topics: item.topics.join(", "),
    }));

    const startTime = Date.now();
    const inputContent = JSON.stringify(itemSummaries);
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a content clustering expert. Group the following content items into topic clusters based on thematic similarity. Return a JSON array of objects with "idx" (original index) and "clusterId" (a short descriptive cluster name like "ai-tools", "startup-funding", "remote-work", etc.). Only return the JSON array, no other text.`,
        },
        {
          role: "user",
          content: inputContent,
        },
      ],
      response_format: { type: "json_object" },
    });

    trackLLMGeneration({
      distinctId: "system",
      model: "gpt-4o-mini",
      provider: "openai",
      input: inputContent.slice(0, 500),
      output: response.choices[0].message.content?.slice(0, 500),
      inputTokens: response.usage?.prompt_tokens,
      outputTokens: response.usage?.completion_tokens,
      totalTokens: response.usage?.total_tokens,
      latencyMs: Date.now() - startTime,
      success: true,
      metadata: { feature: "topic_clustering" },
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    const clusters = result.clusters || result.data || [];

    if (Array.isArray(clusters)) {
      for (const cluster of clusters) {
        if (typeof cluster.idx === "number" && items[cluster.idx]) {
          items[cluster.idx].clusterId = cluster.clusterId;
        }
      }
    }

    return items;
  } catch (error) {
    console.error("AI clustering error:", error);
    return items;
  }
}

export async function calculateVelocity(
  items: TrendingItem[]
): Promise<TrendingItem[]> {
  for (const item of items) {
    const engagementTotal = item.likes + item.comments * 3 + item.shares * 5;
    
    const publishedDate = item.publishedAt ? new Date(item.publishedAt) : new Date();
    const hoursAgo = (Date.now() - publishedDate.getTime()) / (1000 * 60 * 60);
    
    const velocityRate = hoursAgo > 0 ? engagementTotal / hoursAgo : engagementTotal;
    
    if (velocityRate > 100) {
      item.velocity = "rising";
    } else if (velocityRate > 20) {
      item.velocity = "stable";
    } else {
      item.velocity = "declining";
    }
  }

  return items;
}

export async function fetchTrendingIntelligence(
  userId: number,
  options: {
    sources?: string[];
    customTopics?: string[];
    maxResults?: number;
  } = {}
): Promise<TrendingItem[]> {
  const topics = options.customTopics && options.customTopics.length > 0
    ? options.customTopics
    : await getUserTopics(userId);

  if (topics.length === 0) {
    return [];
  }

  const sources = options.sources || ["web_search", "newsletter", "rss", "reddit"];
  const allItems: TrendingItem[] = [];

  const searchPromises: Promise<void>[] = [];

  if (sources.includes("web_search")) {
    searchPromises.push(
      (async () => {
        const webQuery = topics.slice(0, 5).join(" OR ");
        const webResults = await searchWebWithTavily(`${webQuery} trending news insights`, {
          maxResults: options.maxResults || 15,
        });
        
        for (const result of webResults) {
          allItems.push({
            source: "web_search",
            sourceUrl: result.url,
            title: result.title,
            content: result.content,
            authorName: null,
            publishedAt: result.publishedDate ? new Date(result.publishedDate) : null,
            topics: topics.filter(t => 
              result.title.toLowerCase().includes(t.toLowerCase()) ||
              result.content.toLowerCase().includes(t.toLowerCase())
            ),
            relevanceScore: Math.round((result.score || 0.5) * 100),
            engagementScore: 0,
            likes: 0,
            comments: 0,
            shares: 0,
          });
        }
      })()
    );
  }

  if (sources.includes("newsletter")) {
    searchPromises.push(
      (async () => {
        const newsletters = await searchNewslettersWithApify(topics);
        
        for (const item of newsletters) {
          allItems.push({
            source: "newsletter",
            sourceUrl: item.url,
            title: item.title,
            content: item.content,
            authorName: item.authorName || null,
            publishedAt: item.publishedDate ? new Date(item.publishedDate) : null,
            topics: topics.filter(t => 
              (item.title || "").toLowerCase().includes(t.toLowerCase()) ||
              (item.content || "").toLowerCase().includes(t.toLowerCase())
            ),
            relevanceScore: 50,
            engagementScore: 0,
            likes: 0,
            comments: 0,
            shares: 0,
          });
        }
      })()
    );
  }

  if (sources.includes("rss")) {
    searchPromises.push(
      (async () => {
        const rssItems = await searchRSSFeeds(topics);
        
        for (const item of rssItems) {
          allItems.push({
            source: "rss",
            sourceUrl: item.url,
            title: item.title,
            content: item.content,
            authorName: item.authorName || null,
            publishedAt: item.publishedDate ? new Date(item.publishedDate) : null,
            topics: topics.filter(t => 
              (item.title || "").toLowerCase().includes(t.toLowerCase()) ||
              (item.content || "").toLowerCase().includes(t.toLowerCase())
            ),
            relevanceScore: 40,
            engagementScore: 0,
            likes: 0,
            comments: 0,
            shares: 0,
          });
        }
      })()
    );
  }

  if (sources.includes("reddit")) {
    searchPromises.push(
      (async () => {
        try {
          const { searchRedditPosts, calculateRedditRelevance } = await import("./reddit-scraper");
          const searchQuery = topics.slice(0, 3).join(" ");
          const result = await searchRedditPosts(searchQuery, {
            sort: 'relevance',
            time: 'week',
            limit: 20,
          });
          
          for (const post of result.posts) {
            const matchedTopics = topics.filter(t => 
              post.title.toLowerCase().includes(t.toLowerCase()) ||
              post.selftext.toLowerCase().includes(t.toLowerCase())
            );
            
            allItems.push({
              source: "reddit",
              sourceUrl: post.permalink,
              title: post.title,
              content: post.selftext || post.title,
              authorName: post.author,
              publishedAt: new Date(post.created_utc * 1000),
              topics: matchedTopics,
              relevanceScore: calculateRedditRelevance(post, topics),
              engagementScore: post.score + post.num_comments,
              likes: post.score,
              comments: post.num_comments,
              shares: 0,
            });
          }
        } catch (error) {
          console.error("Reddit search error:", error);
        }
      })()
    );
  }

  await Promise.all(searchPromises);

  const clusteredItems = await clusterTopicsWithAI(allItems);
  const itemsWithVelocity = await calculateVelocity(clusteredItems);

  itemsWithVelocity.sort((a, b) => {
    const aScore = a.relevanceScore + (a.velocity === "rising" ? 20 : 0);
    const bScore = b.relevanceScore + (b.velocity === "rising" ? 20 : 0);
    return bScore - aScore;
  });

  return itemsWithVelocity.slice(0, options.maxResults || 50);
}

export async function saveTrendingContent(
  userId: number,
  items: TrendingItem[]
): Promise<void> {
  if (items.length === 0) return;

  try {
    await db.delete(trendingContent)
      .where(eq(trendingContent.userId, userId));

    for (const item of items) {
      await db.insert(trendingContent).values({
        userId,
        source: item.source,
        sourceUrl: item.sourceUrl,
        title: item.title,
        content: item.content,
        authorName: item.authorName,
        publishedAt: item.publishedAt,
        topics: item.topics,
        relevanceScore: item.relevanceScore,
        engagementScore: item.engagementScore,
        likes: item.likes,
        comments: item.comments,
        shares: item.shares,
        velocity: item.velocity,
        clusterId: item.clusterId,
      });
    }
  } catch (error) {
    console.error("Error saving trending content:", error);
  }
}

export async function getCachedTrendingContent(userId: number): Promise<TrendingItem[]> {
  const items = await db.select()
    .from(trendingContent)
    .where(eq(trendingContent.userId, userId))
    .orderBy(desc(trendingContent.relevanceScore))
    .limit(100);

  return items.map(item => ({
    id: item.id,
    source: item.source,
    sourceUrl: item.sourceUrl,
    title: item.title,
    content: item.content,
    authorName: item.authorName,
    publishedAt: item.publishedAt,
    topics: item.topics,
    relevanceScore: item.relevanceScore,
    engagementScore: item.engagementScore,
    likes: item.likes,
    comments: item.comments,
    shares: item.shares,
    velocity: item.velocity || undefined,
    clusterId: item.clusterId || undefined,
  }));
}

export async function markContentAsRead(contentId: number): Promise<void> {
  await db.update(trendingContent)
    .set({ isRead: true })
    .where(eq(trendingContent.id, contentId));
}

export async function toggleSaveContent(contentId: number): Promise<boolean> {
  const [item] = await db.select()
    .from(trendingContent)
    .where(eq(trendingContent.id, contentId));

  if (!item) return false;

  await db.update(trendingContent)
    .set({ isSaved: !item.isSaved })
    .where(eq(trendingContent.id, contentId));

  return !item.isSaved;
}

interface CrawlResult {
  url: string;
  title: string;
  content: string;
  markdown: string;
  links: string[];
  metadata: Record<string, any>;
}

// Jina Reader - Best free option for LLM-ready web scraping
// Free: 10M tokens with API key, handles JavaScript via ML
export async function crawlWithJinaReader(
  urls: string[],
  options: { maxPages?: number } = {}
): Promise<CrawlResult[]> {
  const jinaApiKey = process.env.JINA_API_KEY;
  const results: CrawlResult[] = [];
  const urlsToProcess = urls.slice(0, options.maxPages || 10);

  for (const url of urlsToProcess) {
    try {
      const headers: Record<string, string> = {
        "Accept": "application/json",
      };
      
      if (jinaApiKey) {
        headers["Authorization"] = `Bearer ${jinaApiKey}`;
      }

      const response = await fetch(`https://r.jina.ai/${url}`, {
        headers,
        signal: AbortSignal.timeout(30000),
      });

      if (!response.ok) {
        console.log(`Jina Reader failed for ${url}: ${response.status}`);
        continue;
      }

      const data = await response.json();
      
      results.push({
        url: data.url || url,
        title: data.title || "",
        content: data.content || data.text || "",
        markdown: data.content || "",
        links: data.links || [],
        metadata: {
          author: data.author || null,
          publishedDate: data.publishedTime || null,
          description: data.description || "",
          siteName: data.siteName || null,
        },
      });
    } catch (error) {
      console.error(`Jina Reader error for ${url}:`, error);
    }
  }

  return results;
}

// Jina Search - Search the web and get LLM-ready results
export async function searchWithJina(
  query: string,
  options: { maxResults?: number } = {}
): Promise<WebSearchResult[]> {
  const jinaApiKey = process.env.JINA_API_KEY;
  
  try {
    const headers: Record<string, string> = {
      "Accept": "application/json",
    };
    
    if (jinaApiKey) {
      headers["Authorization"] = `Bearer ${jinaApiKey}`;
    }

    const response = await fetch(`https://s.jina.ai/${encodeURIComponent(query)}`, {
      headers,
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      console.error("Jina Search error:", response.status);
      return [];
    }

    const data = await response.json();
    
    return (data.data || []).slice(0, options.maxResults || 10).map((r: any) => ({
      title: r.title || "",
      url: r.url || "",
      content: r.content || r.description || "",
      publishedDate: r.publishedTime,
      score: r.score,
    }));
  } catch (error) {
    console.error("Jina Search error:", error);
    return [];
  }
}

// Full Crawl4AI-style crawler with Playwright for JavaScript sites (FREE, open-source)
export async function crawlWithPlaywright(
  urls: string[],
  options: { waitForSelector?: string; scrollToBottom?: boolean; maxPages?: number } = {}
): Promise<CrawlResult[]> {
  const { chromium } = await import("playwright");
  const TurndownService = (await import("turndown")).default;
  const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" });

  const results: CrawlResult[] = [];
  const urlsToProcess = urls.slice(0, options.maxPages || 10);

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    });

    for (const url of urlsToProcess) {
      try {
        const page = await context.newPage();
        await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });

        if (options.waitForSelector) {
          await page.waitForSelector(options.waitForSelector, { timeout: 10000 }).catch(() => {});
        }

        if (options.scrollToBottom) {
          await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
          await page.waitForTimeout(2000);
        }

        const title = await page.title();
        const html = await page.content();

        // Remove unwanted elements
        await page.evaluate(() => {
          const selectors = ["script", "style", "nav", "header", "footer", "aside", ".ads", ".advertisement"];
          selectors.forEach(s => document.querySelectorAll(s).forEach(el => el.remove()));
        });

        const cleanHtml = await page.evaluate(() => {
          const main = document.querySelector("article, main, .content, .post-content, #content");
          return main ? main.innerHTML : document.body.innerHTML;
        });

        const markdown = turndown.turndown(cleanHtml);
        const textContent = await page.evaluate(() => document.body.innerText);

        const links = await page.evaluate(() =>
          Array.from(document.querySelectorAll("a[href]"))
            .map(a => a.getAttribute("href"))
            .filter(h => h && h.startsWith("http"))
        );

        const metadata = await page.evaluate(() => ({
          author: document.querySelector('meta[name="author"]')?.getAttribute("content") || null,
          publishedDate: document.querySelector('meta[property="article:published_time"]')?.getAttribute("content") ||
                        document.querySelector('time[datetime]')?.getAttribute("datetime") || null,
          description: document.querySelector('meta[name="description"]')?.getAttribute("content") || "",
        }));

        results.push({
          url,
          title,
          content: textContent.replace(/\s+/g, " ").trim().slice(0, 5000),
          markdown: markdown.slice(0, 10000),
          links: Array.from(new Set(links as string[])).slice(0, 50),
          metadata,
        });

        await page.close();
      } catch (error) {
        console.error(`Playwright error for ${url}:`, error);
      }
    }
  } finally {
    if (browser) await browser.close();
  }

  return results;
}

// Fast static crawler using cheerio + turndown (FREE, for non-JavaScript sites)
export async function crawlSiteWithCrawl4AI(
  urls: string[],
  options: { extractionPrompt?: string; maxPages?: number } = {}
): Promise<CrawlResult[]> {
  const cheerio = await import("cheerio");
  const TurndownService = (await import("turndown")).default;
  const turndown = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
  });

  const results: CrawlResult[] = [];
  const urlsToProcess = urls.slice(0, options.maxPages || 10);

  for (const url of urlsToProcess) {
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; 15signals-bot/1.0)",
          "Accept": "text/html,application/xhtml+xml",
        },
        signal: AbortSignal.timeout(30000),
      });

      if (!response.ok) {
        console.log(`Failed to fetch ${url}: ${response.status}`);
        continue;
      }

      const html = await response.text();
      const $ = cheerio.load(html);

      // Remove unwanted elements
      $("script, style, nav, header, footer, aside, .ads, .advertisement, .sidebar").remove();

      // Extract metadata
      const title = $("title").text().trim() || 
                   $('meta[property="og:title"]').attr("content") || 
                   $("h1").first().text().trim() || "";
      
      const author = $('meta[name="author"]').attr("content") || 
                    $('[rel="author"]').text().trim() || 
                    $(".author").first().text().trim() || null;
      
      const publishedDate = $('meta[property="article:published_time"]').attr("content") ||
                           $('time[datetime]').attr("datetime") ||
                           $('meta[name="date"]').attr("content") || null;

      const description = $('meta[name="description"]').attr("content") ||
                         $('meta[property="og:description"]').attr("content") || "";

      // Extract main content
      const mainContent = $("article, main, .content, .post-content, .entry-content, #content").first();
      const contentHtml = mainContent.length ? mainContent.html() : $("body").html();

      // Convert to markdown
      const markdown = contentHtml ? turndown.turndown(contentHtml) : "";
      
      // Extract text content
      const textContent = mainContent.length ? mainContent.text() : $("body").text();
      const cleanContent = textContent.replace(/\s+/g, " ").trim();

      // Extract links
      const links: string[] = [];
      $("a[href]").each((_, el) => {
        const href = $(el).attr("href");
        if (href && href.startsWith("http")) {
          links.push(href);
        }
      });

      results.push({
        url,
        title,
        content: cleanContent.slice(0, 5000),
        markdown: markdown.slice(0, 10000),
        links: Array.from(new Set(links)).slice(0, 50),
        metadata: {
          author,
          publishedDate,
          description,
        },
      });
    } catch (error) {
      console.error(`Error crawling ${url}:`, error);
    }
  }

  return results;
}

export async function crawlAndExtractTrending(
  userId: number,
  siteUrls: string[],
  topics: string[]
): Promise<TrendingItem[]> {
  const crawlResults = await crawlSiteWithCrawl4AI(siteUrls, {
    extractionPrompt: `Extract articles, posts, or content relevant to: ${topics.join(", ")}`,
    maxPages: 20,
  });

  const items: TrendingItem[] = [];
  
  for (const result of crawlResults) {
    if (!result.content && !result.markdown) continue;
    
    const content = result.markdown || result.content;
    const relevanceScore = calculateRelevanceScore(content, topics);
    
    if (relevanceScore > 30) {
      items.push({
        source: "custom_crawl",
        sourceUrl: result.url,
        title: result.title,
        content: content.slice(0, 2000),
        authorName: result.metadata?.author || null,
        publishedAt: result.metadata?.publishedDate ? new Date(result.metadata.publishedDate) : null,
        topics: topics.filter(t => content.toLowerCase().includes(t.toLowerCase())),
        relevanceScore,
        engagementScore: 0,
        likes: 0,
        comments: 0,
        shares: 0,
      });
    }
  }

  return items;
}

function calculateRelevanceScore(content: string, topics: string[]): number {
  if (!content) return 0;
  const lowerContent = content.toLowerCase();
  let score = 0;
  
  for (const topic of topics) {
    const regex = new RegExp(topic.toLowerCase(), 'gi');
    const matches = lowerContent.match(regex);
    if (matches) {
      score += matches.length * 10;
    }
  }
  
  return Math.min(score, 100);
}

interface ChannelConfig {
  maxLength: number;
  style: string;
  instructions: string;
}

const CHANNEL_CONFIGS: Record<string, ChannelConfig> = {
  linkedin: {
    maxLength: 3000,
    style: "professional, thought-provoking, educational",
    instructions: `Create a LinkedIn post. Use professional language suitable for B2B professionals. 
      Include a compelling hook in the first line. 
      Use line breaks for readability.
      Add a call-to-action at the end.
      Do NOT include hashtags.
      Keep it under 3000 characters.`
  },
  twitter: {
    maxLength: 280,
    style: "concise, punchy, conversational",
    instructions: `Create a tweet. Be concise and impactful.
      Use casual, engaging language.
      Include a strong hook.
      Keep it under 280 characters total.
      Do NOT include hashtags.`
  },
  threads: {
    maxLength: 500,
    style: "casual, conversational, authentic",
    instructions: `Create a Threads post. Be conversational and authentic.
      Use a friendly, casual tone.
      Share a personal take or insight.
      Keep it under 500 characters.
      Do NOT include hashtags.`
  }
};

export async function generateChannelDraft(
  channel: string,
  sourceContent: string,
  sourceTitle?: string
): Promise<string> {
  const openai = getOpenAI();
  if (!openai) {
    throw new Error("OpenAI API key not configured. Please add your OpenAI API key in Settings.");
  }
  
  const config = CHANNEL_CONFIGS[channel] || CHANNEL_CONFIGS.linkedin;
  
  const truncatedContent = sourceContent.slice(0, 2000);
  
  const prompt = `Based on this article/content, create a ${channel} post that shares key insights or a unique perspective.

SOURCE ARTICLE:
Title: ${sourceTitle || 'Untitled'}
Content: ${truncatedContent}

INSTRUCTIONS:
${config.instructions}

Style: ${config.style}

Write ONLY the post content, nothing else. No preamble or explanation.`;

  try {
    const openaiResponse = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are an expert content creator for ${channel}. You transform articles into engaging posts that position the author as a thought leader.`
        },
        {
          role: "user", 
          content: prompt
        }
      ],
      max_tokens: 1000,
      temperature: 0.7,
    });

    return openaiResponse.choices[0]?.message?.content?.trim() || "";
  } catch (error) {
    console.error("Error generating draft:", error);
    throw new Error("Failed to generate draft content");
  }
}
