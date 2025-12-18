# 15signals - Strategic Authority Engagement Platform

## Overview

A LinkedIn personal branding and thought leadership platform that helps founders, B2B professionals, and consultants build their authority through strategic engagement. Focus is on personal branding and thought leadership, NOT sales.

Core features include:
- LinkedIn account connection via Unipile API
- My Posts page with engagement metrics and clickable links to originals
- Connections page with tabs for Connections, Followers, and Pending Invitations
- Post comments viewer (expandable comments on each post)
- Analytics dashboard with engagement trends and top performing posts
- DISC personality profile analysis for optimized engagement
- Engagement pod system for collaborative growth
- AI-powered comment drafting
- Gamification with XP, levels, and achievements

## Recent Changes (December 2024)

- **Engagement Pattern Analysis**: Analyze who a LinkedIn profile engages with most frequently
  - Uses Apify actor (apimaestro~linkedin-profile-posts) to fetch profile's post reactions/comments
  - Database table: engagement_analysis stores top engagers, reaction/comment counts
  - API endpoints: POST /api/enrichment/engagement-analysis, GET /api/enrichment/engagement-analysis/:accountId/:profileId
  - Dialog UI showing top engagers ranked by total engagement (reactions + comments)
  - Caching system: Shows cached results instantly, with "Refresh" button to fetch new data
  - Automation logging: Tracks each analysis run with duration and items found
- **LinkedIn Connection Invitations**: Send connection requests directly from the platform
  - API endpoint: POST /api/linkedin/invite with optional message (up to 300 chars)
  - Uses Unipile API to lookup profile by public identifier then send invitation
  - "Invite to Connect" option added to dropdown menu on Connections/Followers tables
  - Dialog UI showing target profile with optional message field and character counter
- **Bulk Profile Enrichment**: Enrich multiple profiles at once with checkbox selection
  - Selection mode with checkboxes in table view, 50-profile batch limit
  - POST /api/enrichment/bulk endpoint with ownership validation and 500/month quota
  - Floating action bar showing selected count with "Enrich Selected" button
  - Status icons showing loading/success/error states per profile
  - Expandable row sections for viewing enriched data
- **Intelligence Tab - Trending Content Discovery**: New multi-source content discovery combining web search, newsletters, and RSS feeds
  - Database table: trending_content for storing discovered content with source, relevance, and velocity tracking
  - Service: server/intelligence-service.ts with Tavily web search, Apify newsletter scraper, and RSS feed integration
  - AI-powered topic clustering using OpenAI to group similar content across platforms
  - Velocity detection: Identifies rising, stable, or declining topics based on engagement patterns
  - API endpoints: GET /api/intelligence/trending/:userId, /api/intelligence/cached/:userId, /api/intelligence/topics/:userId
  - POST /api/intelligence/read/:contentId, /api/intelligence/save/:contentId, GET /api/intelligence/web-search
  - Intelligence tab added to Engage page with source filters (Web, Newsletter, RSS)
  - TrendingContentCard component showing content with source badges, velocity indicators, and cluster tags
  - Supports custom topic search and saved Sidekick topics
  - Requires TAVILY_API_KEY secret for web search (optional - gracefully handles missing key)
- **Jina Reader Integration**: Best free option for LLM-ready web scraping (10M free tokens with API key)
  - API endpoints: POST /api/intelligence/jina (scrape URLs), GET /api/intelligence/jina-search (web search)
  - Handles JavaScript sites via ML-based content inference
  - Returns clean LLM-ready markdown
  - 200 requests/min with API key (vs 20/min without)
  - Optional JINA_API_KEY secret for higher rate limits
- **Crawl4AI Custom Site Scraping**: Added ability to scrape specific websites using open-source libraries (FREE, no API costs)
  - Uses cheerio (HTML parsing) + turndown (HTML to Markdown) - completely free, no external API required
  - API endpoints: POST /api/intelligence/crawl (filtered by topics), POST /api/intelligence/crawl-raw (raw markdown)
  - Extracts clean markdown content optimized for AI processing
  - Relevance scoring filters results based on user's configured topics
  - Useful for scraping industry blogs, competitor sites, or specific content sources
  - No API key required - runs entirely self-hosted
  - **Playwright support for JavaScript sites**: POST /api/intelligence/crawl-js with options: waitForSelector, scrollToBottom
  - Two crawlers available: cheerio (fast, static sites) and Playwright (slower, handles SPAs/JavaScript)
- **Advanced Analytics Dashboard**: Enhanced analytics with tabbed interface
  - Overview tab: Post metrics, engagement charts, top performing posts
  - Leaderboard tab: See who engages most with your content (biggest supporters)
  - Insights tab: AI-powered recommendations for best posting times, days, and content types
  - Database tables: profile_viewers, post_engagement_tracking, engagement_leaderboard, post_analytics, growth_metrics
  - API endpoints: GET /api/analytics/profile-viewers/:userId, /api/analytics/leaderboard/:userId, POST /api/analytics/build-leaderboard/:userId
  - GET /api/analytics/growth/:userId, /api/analytics/posts/:userId, /api/analytics/insights/:userId
- **API Usage Tracking & Limits**: Store and display LinkedIn API limits with optimization suggestions
  - Created provider-limits.ts with all LinkedIn limits (connections, profiles, searches, messages, etc.)
  - Database table api_usage_tracking to track daily usage per account per action
  - Usage tracking integrated into key routes (posts, connections, followers, search)
  - UsageDashboard component on Settings page showing usage bars, warnings, and tips
  - API endpoints: GET /api/usage/limits, /api/usage/summary/:id, /api/usage/history/:id
- **Single LinkedIn Account Per User**: Enforced one LinkedIn account per user (multi-account support reserved for paid tier)
  - Added UNIQUE constraint on linkedin_accounts.user_id column
  - Implemented atomic upsert using PostgreSQL ON CONFLICT for race-condition safety
  - When user connects a new account, old Unipile account is disconnected after new one is saved
  - All flows (connect endpoint, webhook) use upsert to prevent duplicates
- **Topic-Based Post Discovery (Engage Page)**: Find LinkedIn posts matching your Sidekick topics
  - API endpoint: GET /api/discover/posts/:userId - fetches feed and filters by topic keywords
  - API endpoint: GET /api/discover/feed/:userId - get raw LinkedIn feed posts
  - Relevance scoring based on keyword matches and engagement metrics
  - Real-time feed discovery replacing mock data
- **Connection Post Drill-Down**: View posts from any connection or follower
  - API endpoint: GET /api/discover/user-posts/:accountId/:identifier
  - Expandable posts section in PersonCard on Connections page
  - Shows post content, reactions, comments, and links to original
- **AI Post Analysis**: Analyze a connection's posts to understand their themes
  - API endpoint: POST /api/discover/analyze-posts
  - Identifies topics, expertise, content style, and engagement opportunities
  - Uses OpenAI via Replit AI Integrations (gpt-4o-mini)
  - Displayed in PersonCard with expandable analysis section
- **Multi-tenant Engagement Analysis**: Fixed per-account progress tracking
  - Progress stored in Map keyed by linkedinAccountId
  - API endpoint updated: GET /api/engagement/progress/:linkedinAccountId
- **Quora Content Discovery**: Find Quora questions matching your Sidekick topics
  - API endpoint: GET /api/discover/quora/:userId - searches Quora via Apify actor
  - Uses fatihtahta~quora-scraper actor with user's topic keywords
  - Relevance scoring based on keyword matches and engagement metrics
  - Quora tab added to Engage page with orange-themed cards
  - Requires APIFY_API_TOKEN secret
- **Reddit Content Discovery**: Find Reddit posts matching your topics
  - API endpoint: GET /api/discover/reddit/:userId - searches Reddit via Apify actor
  - Uses trudax/reddit-scraper-lite actor
  - Relevance scoring based on keyword matches and engagement (score, comments)
  - Reddit tab added to Engage page with red-themed cards
  - Requires APIFY_API_TOKEN secret
- **Multi-Platform Topic Search**: Search for any topic across LinkedIn, Quora, AND Reddit
  - Topic input field on Engage page to search by custom topics
  - All three platforms support ad-hoc topic search (not just saved Sidekick topics)
  - LinkedIn uses Unipile search API (/api/v1/search/posts)
  - Quora and Reddit use respective Apify scrapers with topic as search query
- **AI Sidekick Training System**: New feature for training AI to identify engagement opportunities
  - Database tables: sidekick_topics, sidekick_profile_criteria, sidekick_profile_examples, sidekick_post_examples
  - Classification tables: profile_classifications, content_snapshots, topic_metrics, agent_runs
  - Training page with 4 tabs: Topics, People Criteria, Profile Examples, Content Examples
  - Full CRUD API endpoints at /api/sidekick/*
  - OpenAI integration via Replit AI Integrations (no API key required, billed to credits)
- **PostgreSQL Caching System**: Implemented local caching for LinkedIn connections and followers
  - New tables: linkedin_connections, linkedin_followers, linkedin_sync_state
  - Sync service with pagination, incremental updates, and inactive marking
  - Frontend loads from cached database instead of live API calls for faster loading
  - Sync status indicator showing last sync time and cached counts
  - Manual "Sync Network" button to refresh data on-demand
- Added Connections page with 3 tabs: Connections, Followers, and Pending Invitations
- My Posts page shows posts with engagement metrics and clickable links to originals
- Added Post Comments viewer with expandable sections showing comment details
- Created Analytics dashboard with engagement trends charts and top performing posts
- Added API routes for pending invitations, post comments, company profiles
- Saved Unipile SDK documentation to docs/unipile-api.md for future reference
- **LinkedIn Boolean Search**: Enhanced LinkedIn post search with advanced filtering
  - LinkedInSearchOptions interface: keyword, limit, dateFilter, sortType, pageNumber
  - dateFilter options: past-24h, past-week, past-month
  - sortType options: top_match, date_posted
  - Pagination support via pageNumber
  - API endpoint: GET /api/discover/posts/:userId with optional query params
- **Automation Logging System**: Track all scraper and research operations
  - Database table: automation_logs with provider, taskType, status, durationMs, itemsFound, error, query, parameters (jsonb)
  - Storage methods: createAutomationLog, updateAutomationLog, getAutomationLogs
  - API endpoint: GET /api/automation/logs/:userId with limit param
  - LinkedIn and Quora discovery routes instrumented with logging
  - AutomationLogsSection component on Settings page with live polling every 30s
  - Shows provider badges (LinkedIn/Quora/Reddit/Research), status badges, duration, and items found

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, using Vite as the build tool
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom theme variables and CSS-in-JS via class-variance-authority
- **Icons**: Phosphor Icons and Lucide React

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **Build Process**: esbuild for server bundling, Vite for client
- **API Design**: RESTful endpoints under `/api` prefix
- **Session Management**: Express sessions with connect-pg-simple for PostgreSQL storage

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts` with Drizzle table definitions
- **Migrations**: Drizzle Kit with `db:push` command
- **Connection**: pg Pool with `DATABASE_URL` environment variable

### Key Data Models
- Users with authentication (bcrypt password hashing)
- LinkedIn accounts (connected via Unipile)
- Monitored posts with strategic fit scores and DISC profiles
- Pod members, requests, and engagements for collaborative features
- User performance tracking (XP, levels, badges, streaks)

### Authentication
- Custom email/password authentication with bcrypt
- No session-based auth middleware currently implemented (demo user ID hardcoded)

## External Dependencies

### Unipile Integration
- **Purpose**: LinkedIn account connection and profile scraping
- **SDK**: `unipile-node-sdk`
- **Configuration**: Requires `UNIPILE_DSN` and `UNIPILE_API_KEY` environment variables
- **Features**: Hosted auth links, profile retrieval, account status checking

### Database
- **PostgreSQL**: Primary data store
- **Required**: `DATABASE_URL` environment variable
- **ORM**: Drizzle ORM for type-safe queries

### Fonts
- Google Fonts: Inter (body), Outfit (headings), JetBrains Mono (code)

### Build Tools
- Vite plugins for Replit integration (cartographer, dev-banner, runtime-error-modal)
- Custom meta images plugin for OpenGraph tags