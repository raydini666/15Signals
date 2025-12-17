const REDDIT_USER_AGENT = '15signals/1.0 (Content Discovery Bot)';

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

async function fetchRedditJson(url: string, retries = 2): Promise<any> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const response = await fetch(url, {
      headers: {
        'User-Agent': REDDIT_USER_AGENT,
        'Accept': 'application/json',
      },
    });

    if (response.ok) {
      return response.json();
    }

    if (response.status === 429) {
      if (attempt < retries) {
        const waitTime = (attempt + 1) * 2000;
        console.log(`Reddit rate limit hit, waiting ${waitTime}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }
      throw new Error('Reddit rate limit exceeded. Please wait a few seconds and try again.');
    }

    throw new Error(`Reddit API error: ${response.status} ${response.statusText}`);
  }

  throw new Error('Reddit API: max retries exceeded');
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
  const { subreddit, sort = 'relevance', time = 'week', limit = 25 } = options;

  let url: string;
  if (subreddit) {
    url = `https://www.reddit.com/r/${subreddit}/search.json?q=${encodeURIComponent(query)}&restrict_sr=1&sort=${sort}&t=${time}&limit=${limit}`;
  } else {
    url = `https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&sort=${sort}&t=${time}&limit=${limit}`;
  }

  try {
    const data = await fetchRedditJson(url);
    const posts: RedditPost[] = data.data.children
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

    return {
      posts,
      query,
      subreddit,
      after: data.data.after,
    };
  } catch (error: any) {
    console.error('Reddit search error:', error.message);
    throw error;
  }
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
