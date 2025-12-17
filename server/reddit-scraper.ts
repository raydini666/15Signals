const BROWSER_USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
];

function getRandomUserAgent(): string {
  return BROWSER_USER_AGENTS[Math.floor(Math.random() * BROWSER_USER_AGENTS.length)];
}

export interface RedditPost {
  id: string;
  title: string;
  selftext: string;
  author: string;
  subreddit: string;
  subreddit_name_prefixed: string;
  score: number;
  upvote_ratio: number;
  num_comments: number;
  created_utc: number;
  url: string;
  permalink: string;
  thumbnail?: string;
  is_self: boolean;
  link_flair_text?: string;
}

export interface RedditSearchResult {
  posts: RedditPost[];
  query: string;
  subreddit?: string;
  after?: string;
}

async function fetchRedditJson(url: string, retries = 3): Promise<any> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': getRandomUserAgent(),
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Sec-Fetch-User': '?1',
          'Upgrade-Insecure-Requests': '1',
        },
      });

      if (response.ok) {
        return response.json();
      }

      if (response.status === 429 || response.status === 403) {
        if (attempt < retries) {
          const waitTime = (attempt + 1) * 3000;
          console.log(`Reddit ${response.status} error, waiting ${waitTime}ms before retry (attempt ${attempt + 1}/${retries})...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
        throw new Error(`Reddit blocked request after ${retries} retries. Status: ${response.status}`);
      }

      throw new Error(`Reddit API error: ${response.status} ${response.statusText}`);
    } catch (error: any) {
      if (attempt < retries && error.message?.includes('fetch')) {
        const waitTime = (attempt + 1) * 2000;
        console.log(`Reddit fetch error, retrying in ${waitTime}ms...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }
      throw error;
    }
  }

  throw new Error('Reddit API: max retries exceeded');
}

async function fetchFromPullPush(query: string, limit: number = 25): Promise<RedditPost[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  
  try {
    const url = `https://api.pullpush.io/reddit/search/submission/?q=${encodeURIComponent(query)}&size=${limit}&sort=desc&sort_type=score`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': getRandomUserAgent(),
        'Accept': 'application/json',
      },
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      console.log(`PullPush API ${response.status}`);
      return [];
    }

    const data = await response.json();
    return (data.data || []).map((item: any) => ({
      id: item.id || '',
      title: item.title || '',
      selftext: item.selftext || '',
      author: item.author || '[deleted]',
      subreddit: item.subreddit || '',
      subreddit_name_prefixed: `r/${item.subreddit || ''}`,
      score: item.score || 0,
      upvote_ratio: item.upvote_ratio || 0,
      num_comments: item.num_comments || 0,
      created_utc: item.created_utc || Date.now() / 1000,
      url: item.url || '',
      permalink: item.permalink ? `https://reddit.com${item.permalink}` : `https://reddit.com/r/${item.subreddit}/comments/${item.id}`,
      is_self: item.is_self || false,
      link_flair_text: item.link_flair_text,
    }));
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      console.log('PullPush API timeout');
    } else {
      console.error('PullPush API error:', error.message);
    }
    return [];
  }
}

async function fetchRedditRSS(subreddit: string, sort: string = 'hot'): Promise<RedditPost[]> {
  try {
    const url = `https://old.reddit.com/r/${subreddit}/${sort}.rss`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': getRandomUserAgent(),
        'Accept': 'application/rss+xml, application/xml, text/xml',
      },
    });

    if (!response.ok) {
      console.log(`Reddit RSS ${response.status} for r/${subreddit}`);
      return [];
    }

    const xml = await response.text();
    const posts: RedditPost[] = [];
    
    const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
    let match;
    
    while ((match = entryRegex.exec(xml)) !== null) {
      const entry = match[1];
      const id = entry.match(/<id>t3_([^<]+)<\/id>/)?.[1] || '';
      const title = entry.match(/<title>([^<]*)<\/title>/)?.[1] || '';
      const author = entry.match(/<name>\/u\/([^<]+)<\/name>/)?.[1] || '';
      const updated = entry.match(/<updated>([^<]+)<\/updated>/)?.[1] || '';
      const link = entry.match(/<link href="([^"]+)"/)?.[1] || '';
      const content = entry.match(/<content[^>]*>([^<]*)<\/content>/)?.[1] || '';
      
      if (id && title) {
        posts.push({
          id,
          title: decodeHTMLEntities(title),
          selftext: decodeHTMLEntities(content),
          author,
          subreddit,
          subreddit_name_prefixed: `r/${subreddit}`,
          score: 0,
          upvote_ratio: 0,
          num_comments: 0,
          created_utc: new Date(updated).getTime() / 1000,
          url: link,
          permalink: link,
          is_self: true,
        });
      }
    }
    
    return posts;
  } catch (error) {
    console.error(`Reddit RSS error for r/${subreddit}:`, error);
    return [];
  }
}

function decodeHTMLEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

const TOPIC_SUBREDDITS: Record<string, string[]> = {
  'artificial intelligence': ['artificial', 'MachineLearning', 'ChatGPT', 'OpenAI'],
  'ai': ['artificial', 'MachineLearning', 'ChatGPT', 'OpenAI', 'LocalLLaMA'],
  'automation': ['automation', 'nocode', 'zapier', 'n8n'],
  'machine learning': ['MachineLearning', 'learnmachinelearning', 'MLQuestions'],
  'sales': ['sales', 'SaaS', 'startups', 'Entrepreneur'],
  'b2b': ['sales', 'SaaS', 'startups', 'B2BSaaS'],
  'growth': ['GrowthHacking', 'startups', 'Entrepreneur', 'SaaS'],
  'linkedin': ['linkedin', 'LinkedInLunatics', 'recruitinghell'],
  'startup': ['startups', 'Entrepreneur', 'SaaS', 'smallbusiness'],
  'marketing': ['marketing', 'DigitalMarketing', 'socialmedia', 'SEO'],
  'technology': ['technology', 'tech', 'programming', 'webdev'],
  'business': ['business', 'Entrepreneur', 'smallbusiness', 'startups'],
};

function getSubredditsForTopics(topics: string[]): string[] {
  const subreddits = new Set<string>();
  
  for (const topic of topics) {
    const lowerTopic = topic.toLowerCase();
    for (const [key, subs] of Object.entries(TOPIC_SUBREDDITS)) {
      if (lowerTopic.includes(key) || key.includes(lowerTopic)) {
        subs.forEach(sub => subreddits.add(sub));
      }
    }
  }
  
  if (subreddits.size === 0) {
    return ['technology', 'business', 'Entrepreneur'];
  }
  
  return Array.from(subreddits).slice(0, 5);
}

export async function searchRedditPosts(
  query: string,
  options: {
    subreddit?: string;
    sort?: 'relevance' | 'hot' | 'top' | 'new' | 'comments';
    time?: 'hour' | 'day' | 'week' | 'month' | 'year' | 'all';
    limit?: number;
  } = {}
): Promise<RedditSearchResult> {
  const { subreddit, limit = 25 } = options;
  
  const posts = await fetchFromPullPush(query, limit);
  
  if (posts.length > 0) {
    const filteredPosts = subreddit 
      ? posts.filter(p => p.subreddit.toLowerCase() === subreddit.toLowerCase())
      : posts;
    
    return {
      posts: filteredPosts.slice(0, limit),
      query,
      subreddit,
    };
  }
  
  const topics = query.split(' ').filter(t => t.length > 2);
  const subreddits = subreddit ? [subreddit] : getSubredditsForTopics(topics);
  
  const allPosts: RedditPost[] = [];
  
  for (const sub of subreddits.slice(0, 3)) {
    await new Promise(resolve => setTimeout(resolve, 500));
    const rssPosts = await fetchRedditRSS(sub, 'hot');
    
    for (const post of rssPosts) {
      const isRelevant = topics.some(topic => 
        post.title.toLowerCase().includes(topic.toLowerCase()) ||
        post.selftext.toLowerCase().includes(topic.toLowerCase())
      );
      if (isRelevant || topics.length === 0) {
        allPosts.push(post);
      }
    }
  }
  
  const uniquePosts = allPosts.filter((post, idx, arr) => 
    arr.findIndex(p => p.id === post.id) === idx
  ).slice(0, limit);

  return {
    posts: uniquePosts,
    query,
    subreddit,
  };
}

export async function getSubredditPosts(
  subreddit: string,
  options: {
    sort?: 'hot' | 'new' | 'top' | 'rising';
    time?: 'hour' | 'day' | 'week' | 'month' | 'year' | 'all';
    limit?: number;
  } = {}
): Promise<RedditPost[]> {
  const { sort = 'hot', time = 'week', limit = 25 } = options;

  let url = `https://www.reddit.com/r/${subreddit}/${sort}.json?limit=${limit}`;
  if (sort === 'top') {
    url += `&t=${time}`;
  }

  try {
    const data = await fetchRedditJson(url);
    return data.data.children
      .filter((child: any) => child.kind === 't3')
      .map((child: any) => ({
        id: child.data.id,
        title: child.data.title,
        selftext: child.data.selftext || '',
        author: child.data.author,
        subreddit: child.data.subreddit,
        subreddit_name_prefixed: child.data.subreddit_name_prefixed,
        score: child.data.score,
        upvote_ratio: child.data.upvote_ratio,
        num_comments: child.data.num_comments,
        created_utc: child.data.created_utc,
        url: child.data.url,
        permalink: `https://reddit.com${child.data.permalink}`,
        thumbnail: child.data.thumbnail !== 'self' && child.data.thumbnail !== 'default' ? child.data.thumbnail : undefined,
        is_self: child.data.is_self,
        link_flair_text: child.data.link_flair_text,
      }));
  } catch (error: any) {
    console.error('Reddit subreddit fetch error:', error.message);
    throw error;
  }
}

export async function searchMultipleTopics(
  topics: string[],
  options: {
    sort?: 'relevance' | 'hot' | 'top' | 'new';
    time?: 'hour' | 'day' | 'week' | 'month' | 'year' | 'all';
    limitPerTopic?: number;
  } = {}
): Promise<RedditPost[]> {
  const { sort = 'relevance', time = 'week', limitPerTopic = 10 } = options;
  
  const allPosts: RedditPost[] = [];
  const seenIds = new Set<string>();

  for (const topic of topics.slice(0, 5)) {
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const result = await searchRedditPosts(topic, {
        sort,
        time,
        limit: limitPerTopic,
      });

      for (const post of result.posts) {
        if (!seenIds.has(post.id)) {
          seenIds.add(post.id);
          allPosts.push(post);
        }
      }
    } catch (error) {
      console.error(`Error searching for topic "${topic}":`, error);
    }
  }

  return allPosts.sort((a, b) => b.score - a.score);
}

export function calculateRedditRelevance(post: RedditPost, keywords: string[]): number {
  const text = `${post.title} ${post.selftext} ${post.subreddit}`.toLowerCase();
  let keywordScore = 0;
  
  for (const keyword of keywords) {
    const regex = new RegExp(keyword.toLowerCase(), 'gi');
    const matches = text.match(regex);
    if (matches) {
      keywordScore += matches.length * 10;
    }
  }
  
  return keywordScore + post.score + post.num_comments;
}
