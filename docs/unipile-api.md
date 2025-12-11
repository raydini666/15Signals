# Unipile Node SDK - LinkedIn API Reference

The Unipile Node.js SDK provides tools to integrate with LinkedIn's API, Email API, and other platforms like WhatsApp, Telegram and Instagram.

## Quick Start

```javascript
import { UnipileClient } from 'unipile-node-sdk';

const client = new UnipileClient('https://{YOUR_DSN}', '{YOUR_ACCESS_TOKEN}');
```

## Account Connection

### Generate Hosted Auth Link
```javascript
await client.account.createHostedAuthLink({
  type: 'create', // or 'reconnect'
  expiresOn: '2024-12-22T12:00:00.701Z',
  api_url: 'your api',
  providers: '*', // * means all providers, or ['LINKEDIN']
  success_redirect_url: 'your success url',
  failure_redirect_url: 'your fail url',
  notify_url: 'your notify url',
  name: 'user_id', // Used to identify which user connected
});
```

### Connect LinkedIn (username/password)
```javascript
await client.account.connectLinkedin({
  username: 'your LinkedIn username',
  password: 'your LinkedIn password',
});
```

### Connect LinkedIn (cookie)
```javascript
await client.account.connectLinkedinWithCookie({
  access_token: 'li_at_cookie_value',
  user_agent: 'Mozilla/5.0...',
});
```

### Solve 2FA Checkpoint
```javascript
await client.account.solveCodeCheckpoint({
  account_id: 'account_id',
  provider: 'LINKEDIN',
  code: '******',
});
```

## User Profiles

### Get Own Profile
```javascript
await client.users.getOwnProfile('account_id');
```

### Get User Profile
```javascript
await client.users.getProfile({
  account_id: 'account_id',
  identifier: 'user_provider_id',
  linkedin_sections: '*', // or ['experience', 'about']
  notify: true, // sends profile view notification
});
```

### Get Company Profile
```javascript
await client.users.getCompanyProfile({
  account_id: 'account_id',
  identifier: 'company_name',
});
```

## Connections/Relations

### List All Connections
```javascript
await client.users.getAllRelations({
  account_id: 'account_id',
});
```

## LinkedIn Posts

### List User's Posts
```javascript
await client.users.getAllPosts({
  account_id: 'account_id',
  identifier: 'user_provider_id', // or use own profile id for own posts
});
```

### Get Single Post
```javascript
await client.users.getPost({
  account_id: 'account_id',
  post_id: 'post_id',
});
```

### Create Post
```javascript
await client.users.createPost({
  account_id: 'account_id',
  text: 'post content',
});
```

### Get Post Comments
```javascript
await client.users.getAllPostComments({
  account_id: 'account_id',
  post_id: 'post_id',
});
```

### Send Comment on Post
```javascript
await client.users.sendPostComment({
  account_id: 'account_id',
  post_id: 'post_id',
  text: 'comment text',
});
```

### Add Reaction to Post
```javascript
await client.users.sendPostReaction({
  account_id: 'account_id',
  post_id: 'post_id',
  reaction_type: 'funny', // like, celebrate, love, insightful, curious
});
```

## Invitations

### Send Invitation
```javascript
await client.users.sendInvitation({
  account_id: 'account_id',
  provider_id: 'user_provider_id',
  message: 'invitation message',
});
```

### List Pending Invitations Sent
```javascript
await client.users.getAllInvitationsSent({
  account_id: 'account_id',
});
```

### Cancel Invitation
```javascript
await client.users.cancelInvitationSent({
  account_id: 'account_id',
  invitation_id: 'invitation_id',
});
```

## Messaging

### Start New Chat
```javascript
await client.messaging.startNewChat({
  account_id: 'account_id',
  attendees_ids: ['user_id'],
  text: 'message text',
});
```

### Send Message
```javascript
await client.messaging.sendMessage({
  chat_id: 'chat_id',
  text: 'Hello World',
});
```

### List Chats
```javascript
await client.messaging.getAllChats({
  account_type: 'LINKEDIN',
  account_id: 'account_id',
  limit: 50,
});
```

## InMail (Premium)

```javascript
await client.messaging.startNewChat({
  account_id: 'account_id',
  attendees_ids: ['user_provider_id'],
  text: 'inmail message',
  options: {
    linkedin: {
      api: 'classic', // or 'recruiter' / 'sales_navigator'
      inmail: true,
    },
  },
});
```

## REST API Endpoints (when SDK method not available)

### List Accounts
```
GET /api/v1/accounts
Headers: X-API-KEY: {api_key}
Response: { items: [...accounts] }
```

### Get Followers
```
GET /api/v1/users/{account_id}/followers
```

### Get Following
```
GET /api/v1/users/{account_id}/following
```

### Get User Comments
```
GET /api/v1/users/{identifier}/comments?account_id={account_id}
```

## Raw Request (for endpoints not in SDK)

```javascript
await client.request.send({
  path: ['linkedin'],
  method: 'POST',
  parameters: { account_id: 'account_id' },
  body: { ... },
});
```

## Error Handling

```javascript
try {
  const result = await client.users.getProfile({...});
} catch (err) {
  if (err instanceof UnsuccessfulRequestError) {
    const { status, type } = err.body;
    // Handle based on status (401, 403, 404, 500) 
    // or type ('errors/disconnected_account', etc.)
  }
}
```

## Common Error Types
- `errors/missing_credentials`
- `errors/invalid_credentials`
- `errors/expired_credentials`
- `errors/disconnected_account`
- `errors/checkpoint_error`
- `errors/insufficient_privileges`

## Rate Limits
- Unipile recommends spacing out calls
- ~100 profiles/day limit for profile fetching
- Batch operations where possible
