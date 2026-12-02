# skymarshal

I use this TypeScript/JavaScript toolkit to work with Bluesky and the AT Protocol. It includes authentication, content management, network analysis, chat/DMs, notifications, profiles, media uploads, bot detection, repository export, and sentiment analysis.

## Installation

```bash
npm install @skymarshal/sdk @atproto/api
```

## Quick Start

```typescript
import {
  AuthManager,
  ContentManager,
  NetworkManager,
  ChatManager,
  NotificationManager,
  ProfileManager,
  PostManager,
  ListsManager,
  FeedsManager,
  MediaManager,
  AnalyticsManager,
  SearchManager,
} from '@skymarshal/sdk';

// Authenticate
const auth = new AuthManager();
await auth.login('myhandle.bsky.social', 'my-app-password');

// Content management
const content = new ContentManager(auth.agent);
const posts = await content.getPosts(auth.did!);
const likes = await content.getLikes(auth.did!);
const reposts = await content.getReposts(auth.did!);

// Create posts with rich text, images, and threads
const post = new PostManager(auth.agent);
await post.createPost({ text: 'Hello from skymarshal!' });
await post.createThread([
  { text: 'Thread part 1' },
  { text: 'Thread part 2' },
]);

// Upload media
const media = new MediaManager(auth.agent);
const blob = await media.uploadImage({
  data: imageBuffer,
  mimeType: 'image/jpeg',
  altText: 'A beautiful sunset',
});

// Network analysis
const network = new NetworkManager(auth.agent);
const mutuals = await network.getMutuals(auth.did!);
const nonFollowers = await network.getNonFollowers(auth.did!);
const followers = await network.getFollowers(auth.did!);
const following = await network.getFollowing(auth.did!);

// Graph operations
await network.follow('did:plc:example');
await network.unfollow('did:plc:example');
await network.block('did:plc:example');
await network.mute('did:plc:example');

// Chat/DMs
const chat = new ChatManager(auth.agent);
const convos = await chat.listConvos();
const messages = await chat.getMessages(convos[0].id);
await chat.sendMessage(convos[0].id, 'Hello!');
await chat.muteConvo(convos[0].id);

// Notifications
const notifications = new NotificationManager(auth.agent);
const { notifications: notifs } = await notifications.listNotifications();
const unread = await notifications.getUnreadCount();
await notifications.markAllRead();

// Filter notifications by type
const likesOnly = await notifications.listNotifications({ 
  filter: ['like'] 
});

// Profile management
const profile = new ProfileManager(auth.agent);
const myProfile = await profile.getProfile(auth.did!);
await profile.updateProfile({ 
  displayName: 'New Name', 
  description: 'Updated bio' 
});

// Lists
const lists = new ListsManager(auth.agent);
const myLists = await lists.getLists(auth.did!);
await lists.createList({ 
  name: 'My List', 
  purpose: 'curatelist',
  description: 'People I follow closely'
});
await lists.addMember(listUri, 'did:plc:example');

// Feeds
const feeds = new FeedsManager(auth.agent);
const timeline = await feeds.getTimeline();
const savedFeeds = await feeds.getSavedFeeds();
const popularFeeds = await feeds.searchFeeds('science');
await feeds.saveFeed(feedUri);
await feeds.pinFeed(feedUri);

// Search with advanced operators
const search = new SearchManager(auth.agent);
const results = await search.searchPosts({
  query: '"exact phrase" -exclude +required',
  sort: 'engagement',
});

// Bot detection & analytics
const analytics = new AnalyticsManager();
const analysis = analytics.analyzeAccount(profile);
console.log(`Bot score: ${analysis.botScore}`);
console.log(`Signals: ${analysis.signals.map(s => s.type).join(', ')}`);

// Batch analysis
const batchResults = analytics.batchAnalyze(mutuals);
const suspicious = batchResults.filter(a => a.botScore > 0.5);
```

## v2.2.0 Features

### Thread Management

Fetch and analyze post threads with built-in caching:

```typescript
import { fetchThread, flattenThread, PostCache, countThreadPosts } from '@skymarshal/sdk/threads';

// Thread fetching with cache (5-minute TTL)
const thread = await fetchThread(auth.agent, 'at://did:plc:xyz/app.bsky.feed.post/abc');

// Flatten nested thread for analysis
const allPosts = flattenThread(thread);
console.log(`Thread contains ${countThreadPosts(thread)} posts`);

// Get unique participants
import { getThreadAuthors } from '@skymarshal/sdk/threads';
const participants = getThreadAuthors(thread);

// Parse Bluesky URLs
import { parsePostUrl, resolvePostUrl } from '@skymarshal/sdk/threads';
const { handle, postId } = parsePostUrl('https://bsky.app/profile/user.bsky.social/post/abc123');
const atUri = await resolvePostUrl(auth.agent, 'https://bsky.app/profile/user.bsky.social/post/abc123');
```

### Analytics & Scoring

Ported from Python (bluebeam, blueye, bluefry) with zero dependencies:

```typescript
import {
  calculateEngagementScore,
  calculateEngagementRate,
  calculatePopularityScore,
  calculateCleanupScore,
  isLikelyBot,
  getCleanupPriority,
  classifyPostType,
} from '@skymarshal/sdk/analytics-utils';

// Engagement scoring (weighted: likes 1×, reposts 3×, replies 2×, quotes 4×)
const score = calculateEngagementScore({
  likes: 50, reposts: 8, replies: 10, quotes: 3
}); // = 50 + 24 + 20 + 12 = 106

// Engagement rate as percentage of followers
const rate = calculateEngagementRate(score, 1000); // 10.6%

// Popularity scoring (50% followers, 30% ratio, 20% activity)
const popularity = calculatePopularityScore({
  followers: 5000, following: 200, postsCount: 500
});

// Bot detection (9 heuristic signals, 0-100+ scale)
const botScore = calculateCleanupScore(profile);
const isBot = isLikelyBot(profile); // threshold: 80
const priority = getCleanupPriority(profile); // 'high' | 'medium' | 'low' | 'none'

// Post type classification
const type = classifyPostType(post); // 'photo' | 'video' | 'link' | 'long_text' | 'question' | 'text'
```

### Graph Analysis

Pure TypeScript social graph analysis (no NetworkX dependency):

```typescript
import {
  degreeCentrality,
  betweennessCentrality,
  calculatePageRank,
  detectCommunities,
  calculateModularity,
  networkDensity,
  averageClustering,
  computeGraphMetrics,
  orbitTier,
} from '@skymarshal/sdk/graph';

// Build graph from followers/following
const nodes = followers.map(f => ({ id: f.did, handle: f.handle }));
const edges = relationships.map(r => ({ source: r.from, target: r.to }));

// Centrality metrics
const degree = degreeCentrality(nodes, edges);
const betweenness = betweennessCentrality(nodes, edges);
const pagerank = calculatePageRank(nodes, edges, { damping: 0.85, iterations: 20 });

// Community detection (label propagation)
const communities = detectCommunities(nodes, edges);
const quality = calculateModularity(nodes, edges, communities);

// All-in-one analysis
const metrics = computeGraphMetrics(nodes, edges);
console.log(`Density: ${metrics.density}, Clustering: ${metrics.clustering}`);

// Orbit classification (0: >20 connections, 1: 5-20, 2: <5)
const tier = orbitTier(connectionCount);
```

### Engagement Manager

TTL-based caching with intelligent refresh:

```typescript
import { EngagementManager } from '@skymarshal/sdk/engagement';

const em = new EngagementManager(auth.agent, {
  // Dynamic TTL based on content age:
  // - Recent (<1 day): 1 hour cache
  // - Medium (1-7 days): 6 hour cache
  // - Old (>7 days): 24 hour cache
});

// Hydrate posts with fresh engagement metrics
const posts = await content.getPosts(auth.did!);
await em.hydrateItems(posts);

// Batch update with concurrency control (10 parallel max)
await em.batchUpdateEngagement(postUris);

// Check cache statistics
const stats = em.getStats();
console.log(`Cache hit rate: ${(stats.hitRate * 100).toFixed(1)}%`);
```

### Deletion Manager

Remote deletion with previews and progress tracking. I handle confirmation and save any required backup before calling these methods:

```typescript
import { DeletionManager } from '@skymarshal/sdk/deletion';

const dm = new DeletionManager(auth);

// Preview content items without deleting
const preview = dm.previewDeletion(items);
console.log(`Will delete ${preview.count} items (${preview.breakdown.posts} posts)`);

// Only after confirmation and saving any required backup externally
await dm.safeDelete(postUri, {
  confirmationRequired: false,
  deleteFromRemote: true,
  createBackup: false,
});

// Batch deletion calls the remote API directly, with no confirmation or backup
const result = await dm.batchDelete(postUris, (progress) => {
  console.log(`${Math.round(progress * 100)}% complete`);
});
console.log(`Deleted: ${result.success}, Failed: ${result.failed}`);

// Parse AT-URIs through the manager
const { repo, collection, rkey } = dm.parseAtUri('at://did:plc:xyz/app.bsky.feed.post/abc');
```

`safeDelete()` rejects with `ValidationError` before deletion if `confirmationRequired` or `createBackup` is true. It does not show a confirmation dialog, create a backup, or return a backup ID. The default options still delete remotely; `deleteFromRemote: false` performs no deletion.

## Managers

| Manager | Description |
|---------|-------------|
| **AuthManager** | Session management, login/logout, token refresh, profile fetch |
| **ContentManager** | Get posts, likes, reposts with engagement scoring and presets |
| **NetworkManager** | Following/followers, mutuals, non-followers, follow/unfollow/block/mute |
| **ChatManager** | List conversations, get/send messages, reactions, mute/unmute, leave |
| **NotificationManager** | List notifications, mark read, unread count, filter by type |
| **ProfileManager** | Get/update profile, avatar, banner, search profiles |
| **PostManager** | Create posts/threads, delete, like/unlike, repost/unrepost |
| **ListsManager** | Create/delete lists, add/remove members, mute/block lists |
| **FeedsManager** | Timeline, custom feeds, save/pin/unpin feeds, search feeds |
| **MediaManager** | Upload images/videos, create embeds, validate dimensions |
| **AnalyticsManager** | Bot detection, engagement analysis, dead thread detection |
| **SearchManager** | Keyword search with operators (`"exact"`, `-exclude`, `+required`) |
| **EngagementManager** | TTL-based engagement caching with age-aware expiry (v2.2.0) |
| **DeletionManager** | Remote deletion, previews, and progress; confirmation and backup handled externally |

## Services

| Service | Description |
|---------|-------------|
| **BackupService** | CAR file export for account backup |
| **VisionService** | Alt text generation (Ollama, OpenAI, Anthropic) |
| **SentimentService** | VADER-based text sentiment analysis |
| **JetstreamService** | Real-time Bluesky firehose streaming via WebSocket |

### VisionService

The VisionService provides image analysis and alt text generation using vision-capable language models. See documentation for full details.

### JetstreamService - Real-time Firehose

Stream real-time posts, likes, follows, and other events from the Bluesky network:

```typescript
import { JetstreamService } from '@skymarshal/sdk/jetstream';

const jetstream = new JetstreamService({
  wantedCollections: ['app.bsky.feed.post', 'app.bsky.feed.like'],
  reconnectOnError: true,
  maxReconnectAttempts: 5
});

// Connect to Jetstream
await jetstream.connect();

// Event listener pattern
jetstream.on('post', (post) => {
  console.log(`${post.authorHandle}: ${post.text}`);
});

jetstream.on('commit', (event) => {
  console.log('Commit:', event.commit.collection, event.commit.operation);
});

// Async iterator pattern
for await (const post of jetstream.streamPosts()) {
  console.log('New post:', post.text);
  if (shouldStop) break;
}

// Stream from specific user
for await (const event of jetstream.streamFromDid('did:plc:...')) {
  console.log('User action:', event.kind);
}

// Stream mentions of a handle
for await (const post of jetstream.streamMentions('alice.bsky.social')) {
  console.log('Mention:', post.text);
}

// Disconnect when done
await jetstream.disconnect();
```

**Features:**
- Browser-compatible WebSocket (native API)
- Auto-reconnect with exponential backoff
- Filter by collections and DIDs at source
- EventEmitter-style API with `on`/`off` methods
- Async iterator support for streaming
- DID → handle cache from identity events
- Full TypeScript types

**Available Collections:**
- `app.bsky.feed.post` - Posts
- `app.bsky.feed.like` - Likes
- `app.bsky.feed.repost` - Reposts
- `app.bsky.graph.follow` - Follows
- `app.bsky.graph.block` - Blocks
- `app.bsky.actor.profile` - Profile updates

See [JETSTREAM_USAGE.md](src/services/JETSTREAM_USAGE.md) for complete documentation and examples.

## Utilities

| Utility | Description |
|---------|-------------|
| **EngagementCache** | Age-based TTL caching (1hr recent, 6hr medium, 24hr old) |
| **PaginationHelper** | Cursor-based pagination with batch fetching |
| **ExportHelper** | CSV/JSON export for posts, followers, analytics |
| **DateUtils** | Date formatting, relative time ("2 hours ago") |
| **BatchUtils** | Batch processing with concurrency control |
| **UriUtils** | AT URI parsing (extract DID, collection, rkey) |
| **PostCache** | Thread caching with 5-minute TTL (v2.2.0) |
| **GraphMetrics** | Centrality, PageRank, community detection (v2.2.0) |
| **AnalyticsUtils** | Engagement/popularity scoring, bot detection (v2.2.0) |

### Engagement Scoring

```typescript
import { calculateEngagementScore, getEngagementPreset } from '@skymarshal/sdk';

// Score formula: likes + (2 × reposts) + (2.5 × replies)
const score = calculateEngagementScore(post);

// Presets based on user's average engagement
const preset = getEngagementPreset(score, userAverageScore);
// Returns: 'dead' | 'low' | 'mid' | 'banger' | 'viral'
```

## Subpath Imports

Import only what you need for smaller bundle sizes:

```typescript
// Managers
import { AuthManager } from '@skymarshal/sdk/auth';
import { ContentManager } from '@skymarshal/sdk/content';
import { NetworkManager } from '@skymarshal/sdk/network';
import { EngagementManager } from '@skymarshal/sdk/engagement';
import { DeletionManager } from '@skymarshal/sdk/deletion';

// Services
import { VisionService } from '@skymarshal/sdk/vision';
import { BackupService } from '@skymarshal/sdk/backup';
import { SentimentService } from '@skymarshal/sdk/sentiment';
import { JetstreamService } from '@skymarshal/sdk/jetstream';

// Utilities (v2.2.0)
import { fetchThread, PostCache, flattenThread } from '@skymarshal/sdk/threads';
import { degreeCentrality, calculatePageRank, detectCommunities } from '@skymarshal/sdk/graph';
import { calculateEngagementScore, isLikelyBot, classifyPostType } from '@skymarshal/sdk/analytics-utils';

// Database (browser IndexedDB)
import { IndexedDBProvider } from '@skymarshal/sdk/database';

// Validation
import { isValidAtUri, isValidHandle, validatePostText } from '@skymarshal/sdk/validation';

// Image processing (browser)
import { processImage, optimizeForBluesky } from '@skymarshal/sdk/image';
```

## Development

Node.js 18 or later is required by `package.json`. From the repository root:

```bash
npm ci
npm run check
npm run build
npm test
```

The build generates `dist/`, and `npm test` runs the compiled tests, so build first. `prepublishOnly` builds the package before publication. Dependencies are installed from `package-lock.json` rather than stored in Git. The third-party AT Protocol client, `@atproto/api`, and its dependencies retain their own licenses in the npm installation.

## Current Limits

- The test sources import `node:test` and `node:assert`, but Node type declarations are missing from the development dependencies. Type checking and building report these missing declarations until they are supplied.
- Deletion confirmation and backup storage require caller integration. `batchDelete()` and `deleteFromRemote()` call the remote API directly.
- `BackupService.exportRepo()` downloads raw CAR data, but record counts and categories are estimates from text scanning. Its category option does not filter the downloaded repository.
- `parseCarFile()` is a placeholder text scanner, not a CAR decoder. It returns empty CIDs and record values, so its output is insufficient for restoring a repository with `importRecords()`.
- `listBackups()` returns an empty array and requires external storage integration. `getBackupInfo()` returns an empty revision string.

## TypeScript Support

Full TypeScript support with exported types:

```typescript
import type {
  // Core types
  Profile,
  Post,
  Notification,
  Conversation,
  Message,
  List,
  FeedGenerator,
  AccountAnalysis,
  BotSignal,
  EngagementPreset,

  // Thread types (v2.2.0)
  ThreadPost,

  // Graph types (v2.2.0)
  GraphNode,
  GraphEdge,
  Community,
  GraphMetrics,
  OrbitDistribution,

  // Analytics types (v2.2.0)
  PostEngagement,
  AccountMetrics,
  AccountProfile,
  CleanupResult,
  PostType,

  // Manager types (v2.2.0)
  EngagementMetrics,
  DeletionOptions,
  DeletionResult,
  ParsedAtUri,
} from '@skymarshal/sdk';
```

## Related Projects

- **[@atproto/api](https://www.npmjs.com/package/@atproto/api)** - AT Protocol client (peer dependency)
- **[skymarshal](https://github.com/lukeslp/skymarshal)** - Python CLI version
- **[bluedrop](https://github.com/lukeslp/bluedrop)** - browser extension for DMs, Zen Mode, and dark mode
- **[bsky-firehose-anonymized-dec-2025](https://github.com/lukeslp/bsky-firehose-anonymized-dec-2025)** - dataset: 101K anonymized Bluesky posts

## License

MIT. See [LICENSE](LICENSE).
