import { UnipileClient } from 'unipile-node-sdk';

if (!process.env.UNIPILE_DSN || !process.env.UNIPILE_API_KEY) {
  console.warn('Warning: UNIPILE_DSN or UNIPILE_API_KEY not set. Unipile features will be disabled.');
} else {
  console.log('Unipile config loaded:', {
    dsn: process.env.UNIPILE_DSN,
    apiKeyPrefix: process.env.UNIPILE_API_KEY?.substring(0, 8) + '...',
  });
}

function normalizeUnipileDsn(dsn: string): string {
  if (!dsn) return '';
  if (dsn.startsWith('https://') || dsn.startsWith('http://')) {
    return dsn;
  }
  return `https://${dsn}`;
}

export const UNIPILE_DSN = normalizeUnipileDsn(process.env.UNIPILE_DSN || '');
export const UNIPILE_API_KEY = process.env.UNIPILE_API_KEY || '';

export const unipileClient = UNIPILE_DSN && UNIPILE_API_KEY
  ? new UnipileClient(UNIPILE_DSN, UNIPILE_API_KEY)
  : null;

export interface LinkedinAuthCredentials {
  username: string;
  password: string;
}

export interface LinkedinAuthCookie {
  access_token: string;
  user_agent: string;
}

export async function connectLinkedinAccount(
  credentials: LinkedinAuthCredentials | LinkedinAuthCookie
): Promise<{ account_id: string; status?: string; checkpoint?: any }> {
  if (!unipileClient) {
    throw new Error('Unipile client not initialized. Please configure UNIPILE_DSN and UNIPILE_API_KEY.');
  }

  try {
    const response = await unipileClient.account.connectLinkedin(credentials as any);
    return {
      account_id: response.account_id,
      status: (response as any).status,
      checkpoint: (response as any).checkpoint,
    };
  } catch (error: any) {
    throw new Error(`Failed to connect LinkedIn account: ${error.message}`);
  }
}

export async function getLinkedinProfile(accountId: string, identifier: string) {
  if (!unipileClient) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const profile = await unipileClient.users.getProfile({
      account_id: accountId,
      identifier,
      linkedin_sections: '*',
      notify: true,
    });
    return profile;
  } catch (error: any) {
    throw new Error(`Failed to fetch LinkedIn profile: ${error.message}`);
  }
}

export async function getLinkedinPosts(accountId: string, profileId: string, limit: number = 20) {
  if (!unipileClient) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const response = await unipileClient.request.send({
      path: ['linkedin', 'posts'],
      method: 'GET',
      parameters: {
        account_id: accountId,
        profile_id: profileId,
        limit: limit.toString(),
      },
    });
    return response;
  } catch (error: any) {
    throw new Error(`Failed to fetch LinkedIn posts: ${error.message}`);
  }
}

export async function listLinkedinAccounts(userId?: number, skipUserFilter: boolean = false): Promise<any[]> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile client not initialized. Please configure UNIPILE_DSN and UNIPILE_API_KEY.');
  }

  try {
    const response = await fetch(`${UNIPILE_DSN}/api/v1/accounts`, {
      method: 'GET',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`API error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();
    const accounts = data.items || data || [];
    
    let linkedinAccounts = accounts.filter((acc: any) => {
      const providerField = acc.provider || acc.type || '';
      return providerField.toUpperCase().includes('LINKEDIN');
    });
    
    console.log('LinkedIn accounts found in Unipile:', linkedinAccounts.length);
    
    if (userId !== undefined && !skipUserFilter) {
      linkedinAccounts = linkedinAccounts.filter((acc: any) => {
        const accountName = acc.name || '';
        return accountName === userId.toString() || accountName === String(userId);
      });
      console.log('LinkedIn accounts after userId filter:', linkedinAccounts.length, 'for userId:', userId);
    }
    
    return linkedinAccounts;
  } catch (error: any) {
    throw new Error(`Failed to list LinkedIn accounts: ${error.message}`);
  }
}

export async function disconnectLinkedinAccount(accountId: string) {
  if (!unipileClient) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    await (unipileClient.account as any).delete(accountId);
    return { success: true };
  } catch (error: any) {
    throw new Error(`Failed to disconnect LinkedIn account: ${error.message}`);
  }
}

export function calculateStrategicFit(post: any, userExpertise: string[]): number {
  let score = 50;
  
  if (post.text && userExpertise.some(exp => post.text.toLowerCase().includes(exp.toLowerCase()))) {
    score += 30;
  }
  
  if (post.likes > 100) score += 10;
  if (post.comments > 20) score += 10;
  
  return Math.min(100, score);
}

export function detectDISCProfile(content: string): string {
  const contentLower = content.toLowerCase();
  
  if (contentLower.includes('result') || contentLower.includes('goal') || contentLower.includes('win')) {
    return 'Dominance';
  }
  if (contentLower.includes('team') || contentLower.includes('connect') || contentLower.includes('inspire')) {
    return 'Influence';
  }
  if (contentLower.includes('support') || contentLower.includes('reliable') || contentLower.includes('stable')) {
    return 'Steadiness';
  }
  if (contentLower.includes('data') || contentLower.includes('analyze') || contentLower.includes('accurate')) {
    return 'Conscientiousness';
  }
  
  return 'Balanced';
}

export interface HostedAuthLinkOptions {
  userId: number;
  successRedirectUrl: string;
  failureRedirectUrl: string;
  notifyUrl?: string;
}

export interface HostedAuthLinkResponse {
  url: string;
  expiresAt: string;
}

export async function createHostedAuthLink(
  options: HostedAuthLinkOptions
): Promise<HostedAuthLinkResponse> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile client not initialized. Please configure UNIPILE_DSN and UNIPILE_API_KEY.');
  }

  const expiresOn = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  try {
    const response = await fetch(`${UNIPILE_DSN}/api/v1/hosted/accounts/link`, {
      method: 'POST',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        type: 'create',
        api_url: UNIPILE_DSN,
        expiresOn,
        providers: ['LINKEDIN'],
        notify_url: options.notifyUrl,
        name: options.userId.toString(),
        success_redirect_url: options.successRedirectUrl,
        failure_redirect_url: options.failureRedirectUrl,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`API error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();

    return {
      url: data.url,
      expiresAt: data.expires_at || expiresOn,
    };
  } catch (error: any) {
    throw new Error(`Failed to create hosted auth link: ${error.message}`);
  }
}

export async function getAccountStatus(accountId: string): Promise<{
  status: string;
  provider: string;
  name?: string;
}> {
  if (!unipileClient) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const account = await (unipileClient.account as any).get(accountId);
    return {
      status: account.connection_params?.status || account.status || 'UNKNOWN',
      provider: account.provider || 'LINKEDIN',
      name: account.name,
    };
  } catch (error: any) {
    throw new Error(`Failed to get account status: ${error.message}`);
  }
}

export async function getOwnLinkedInProfile(accountId: string): Promise<any> {
  if (!unipileClient) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const profile = await unipileClient.users.getOwnProfile(accountId);
    return profile;
  } catch (error: any) {
    throw new Error(`Failed to fetch own LinkedIn profile: ${error.message}`);
  }
}

export async function getMyLinkedInPosts(accountId: string, limit: number = 20): Promise<any> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const profile = await getOwnLinkedInProfile(accountId);
    const providerId = profile.provider_id;
    
    const response = await fetch(`${UNIPILE_DSN}/api/v1/users/${providerId}/posts?account_id=${accountId}&limit=${limit}`, {
      method: 'GET',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`API error: ${response.status} - ${errorData}`);
    }

    return response.json();
  } catch (error: any) {
    throw new Error(`Failed to fetch my LinkedIn posts: ${error.message}`);
  }
}

export async function getLinkedInConnections(accountId: string, limit: number = 100, cursor?: string): Promise<any> {
  if (!unipileClient) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const params: any = { account_id: accountId, limit };
    if (cursor) {
      params.cursor = cursor;
    }
    
    const response = await unipileClient.users.getAllRelations(params);
    return response;
  } catch (error: any) {
    throw new Error(`Failed to fetch LinkedIn connections: ${error.message}`);
  }
}

// Fetch LinkedIn home feed posts from connections/followed accounts
export async function getLinkedInHomeFeed(accountId: string, limit: number = 50): Promise<any> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    // Use Unipile's magic route to access LinkedIn's feed API
    const feedUrl = `${UNIPILE_DSN}/api/v1/linkedin`;
    
    const response = await fetch(feedUrl, {
      method: 'POST',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        account_id: accountId,
        method: 'GET',
        request_url: `https://www.linkedin.com/voyager/api/feed/updatesV2?count=${limit}&q=topMainFeed&moduleKey=home-module`,
        encoding: false,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Feed API error:', errorData);
      // Fall back to search if feed fails
      return { items: [], error: 'Feed API not available' };
    }

    const data = await response.json();
    
    // Transform LinkedIn feed response to our format
    const posts = extractPostsFromFeed(data);
    return { items: posts };
  } catch (error: any) {
    console.error('Failed to fetch LinkedIn feed:', error.message);
    return { items: [], error: error.message };
  }
}

// Helper to extract posts from LinkedIn's feed response format
function extractPostsFromFeed(feedData: any): any[] {
  const posts: any[] = [];
  
  try {
    // LinkedIn feed data structure can vary, handle different formats
    const elements = feedData?.elements || feedData?.data?.elements || feedData?.items || [];
    
    for (const element of elements) {
      // Skip non-post items (ads, suggestions, etc.)
      if (!element || element.type === 'SYSTEM' || element.type === 'AD') continue;
      
      const post = element.value?.activity || element.activity || element.post || element;
      if (!post) continue;
      
      const text = post.commentary?.text?.text || post.text || post.content?.text || '';
      if (!text) continue;
      
      posts.push({
        type: 'POST',
        provider: 'LINKEDIN',
        social_id: post.urn || post.id || element.id,
        share_url: post.shareUrl || `https://www.linkedin.com/posts/${post.id || ''}`,
        date: post.postedAt || post.created?.time || '',
        parsed_datetime: post.created?.time ? new Date(post.created.time).toISOString() : new Date().toISOString(),
        comment_counter: post.socialDetail?.totalSocialActivityCounts?.numComments || post.commentCount || 0,
        reaction_counter: post.socialDetail?.totalSocialActivityCounts?.numLikes || post.likeCount || 0,
        repost_counter: post.socialDetail?.totalSocialActivityCounts?.numShares || 0,
        text: text,
        author: {
          name: post.actor?.name?.text || post.author?.name || 'Unknown',
          public_identifier: post.actor?.publicIdentifier || post.author?.username || '',
          headline: post.actor?.description?.text || post.author?.headline || '',
        },
      });
    }
  } catch (e) {
    console.error('Error parsing feed data:', e);
  }
  
  return posts;
}

export async function getLinkedInFeed(accountId: string, limit: number = 20): Promise<any> {
  // Redirect to home feed function
  return getLinkedInHomeFeed(accountId, limit);
}

// LinkedIn search options interface
export interface LinkedInSearchOptions {
  query: string;
  limit?: number;
  dateFilter?: 'past-day' | 'past-week' | 'past-month' | 'past-year';
  sortType?: 'relevance' | 'date';
  pageNumber?: number;
}

// Search LinkedIn posts by keyword/topic with advanced options (supports Boolean queries)
export async function searchLinkedInPosts(
  accountId: string, 
  queryOrOptions: string | LinkedInSearchOptions, 
  limit: number = 20
): Promise<any> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile client not initialized.');
  }

  // Handle both string query and options object for backward compatibility
  const options: LinkedInSearchOptions = typeof queryOrOptions === 'string' 
    ? { query: queryOrOptions, limit } 
    : queryOrOptions;

  try {
    // Use Unipile's LinkedIn search API to find posts by keyword
    const searchUrl = `${UNIPILE_DSN}/api/v1/linkedin/search?account_id=${encodeURIComponent(accountId)}`;
    
    // Build request body with optional parameters
    const requestBody: Record<string, any> = {
      api: 'classic',
      category: 'posts',
      keyword: options.query, // Use 'keyword' for Boolean search support
      limit: options.limit || limit,
    };
    
    // Add optional filters if provided
    if (options.dateFilter) {
      requestBody.date_filter = options.dateFilter;
    }
    if (options.sortType) {
      requestBody.sort_type = options.sortType;
    }
    if (options.pageNumber && options.pageNumber > 1) {
      requestBody.page_number = options.pageNumber;
    }
    
    const response = await fetch(searchUrl, {
      method: 'POST',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Search API error: ${response.status} - ${errorData}`);
    }

    return response.json();
  } catch (error: any) {
    throw new Error(`Failed to search LinkedIn posts: ${error.message}`);
  }
}

export async function getLinkedInFollowers(accountId: string, limit: number = 100, cursor?: string): Promise<any> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    let url = `${UNIPILE_DSN}/api/v1/users/followers?account_id=${accountId}&limit=${limit}`;
    if (cursor) {
      url += `&cursor=${cursor}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`API error: ${response.status} - ${errorData}`);
    }

    return response.json();
  } catch (error: any) {
    throw new Error(`Failed to fetch LinkedIn followers: ${error.message}`);
  }
}

export async function getLinkedInFollowing(accountId: string, limit: number = 100, cursor?: string): Promise<any> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    let url = `${UNIPILE_DSN}/api/v1/users/following?account_id=${accountId}&limit=${limit}`;
    if (cursor) {
      url += `&cursor=${cursor}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`API error: ${response.status} - ${errorData}`);
    }

    return response.json();
  } catch (error: any) {
    throw new Error(`Failed to fetch LinkedIn following: ${error.message}`);
  }
}

export async function getLinkedInUserComments(accountId: string, identifier: string, limit: number = 100, cursor?: string): Promise<any> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    let url = `${UNIPILE_DSN}/api/v1/users/${identifier}/comments?account_id=${accountId}&limit=${limit}`;
    if (cursor) {
      url += `&cursor=${cursor}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`API error: ${response.status} - ${errorData}`);
    }

    return response.json();
  } catch (error: any) {
    throw new Error(`Failed to fetch LinkedIn user comments: ${error.message}`);
  }
}

export async function getLinkedInPendingInvitations(accountId: string): Promise<any> {
  if (!unipileClient) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const invitations = await unipileClient.users.getAllInvitationsSent({
      account_id: accountId,
    });
    return invitations;
  } catch (error: any) {
    throw new Error(`Failed to fetch pending invitations: ${error.message}`);
  }
}

export async function getLinkedInPostComments(accountId: string, postId: string, limit: number = 50): Promise<any> {
  if (!unipileClient) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const comments = await unipileClient.users.getAllPostComments({
      account_id: accountId,
      post_id: postId,
    });
    return comments;
  } catch (error: any) {
    throw new Error(`Failed to fetch post comments: ${error.message}`);
  }
}

export async function postLinkedInComment(
  accountId: string, 
  postSocialId: string, 
  text: string,
  replyToCommentId?: string,
  mentions?: Array<{ name: string; profile_id: string }>
): Promise<any> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile not configured.');
  }

  try {
    const body: any = {
      account_id: accountId,
      text: text,
    };
    
    if (replyToCommentId) {
      body.comment_id = replyToCommentId;
    }
    
    if (mentions && mentions.length > 0) {
      body.mentions = mentions;
    }

    const response = await fetch(`https://${UNIPILE_DSN}/api/v1/posts/${encodeURIComponent(postSocialId)}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': UNIPILE_API_KEY,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Unipile API error: ${response.status} - ${errorText}`);
    }

    return await response.json();
  } catch (error: any) {
    throw new Error(`Failed to post comment: ${error.message}`);
  }
}

export async function getLinkedInCompanyProfile(accountId: string, identifier: string): Promise<any> {
  if (!unipileClient) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const profile = await unipileClient.users.getCompanyProfile({
      account_id: accountId,
      identifier,
    });
    return profile;
  } catch (error: any) {
    throw new Error(`Failed to fetch company profile: ${error.message}`);
  }
}

export async function getProfileViewers(accountId: string): Promise<any> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const response = await fetch(`${UNIPILE_DSN}/api/v1/linkedin`, {
      method: 'POST',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        account_id: accountId,
        method: 'GET',
        request_url: 'https://www.linkedin.com/voyager/api/identity/wvmpCards',
        encoding: false,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Profile viewers API error: ${response.status} - ${errorData}`);
    }

    return response.json();
  } catch (error: any) {
    throw new Error(`Failed to fetch profile viewers: ${error.message}`);
  }
}

export async function getPostReactions(accountId: string, postId: string): Promise<any> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const response = await fetch(`${UNIPILE_DSN}/api/v1/linkedin/posts/${postId}/reactions?account_id=${accountId}`, {
      method: 'GET',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Post reactions API error: ${response.status} - ${errorData}`);
    }

    return response.json();
  } catch (error: any) {
    throw new Error(`Failed to fetch post reactions: ${error.message}`);
  }
}

export async function sendConnectionInvitation(
  accountId: string, 
  providerId: string, 
  message?: string
): Promise<any> {
  if (!UNIPILE_DSN || !UNIPILE_API_KEY) {
    throw new Error('Unipile client not initialized.');
  }

  try {
    const body: any = {
      provider_id: providerId,
      account_id: accountId,
    };
    
    if (message) {
      body.message = message;
    }

    const response = await fetch(`${UNIPILE_DSN}/api/v1/users/invite`, {
      method: 'POST',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Invitation API error: ${response.status} - ${errorData}`);
    }

    return response.json();
  } catch (error: any) {
    throw new Error(`Failed to send invitation: ${error.message}`);
  }
}
