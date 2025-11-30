# YouSearch - Architecture Documentation

## Project Structure

```
yousearch/
├── app/
│   ├── api/
│   │   └── videos/
│   │       ├── search/
│   │       │   └── route.ts          # Search API endpoint
│   │       └── sync/
│   │           └── route.ts          # YouTube sync API endpoint
│   ├── layout.tsx                    # Root layout
│   ├── globals.css                   # Global styles
│   └── page.tsx                      # Home page (search UI)
│
├── components/
│   ├── SearchInterface.tsx           # Main search component
│   └── SyncButton.tsx                # YouTube sync button
│
├── lib/
│   ├── prisma.ts                     # Prisma client singleton
│   ├── youtube.ts                    # YouTube API wrapper
│   └── types.ts                      # TypeScript type definitions
│
├── prisma/
│   └── schema.prisma                 # Database schema
│
├── .env.example                      # Environment variables template
├── package.json                      # Dependencies
├── tsconfig.json                     # TypeScript config
├── tailwind.config.ts                # Tailwind config
├── README.md                         # Full documentation
├── QUICKSTART.md                     # Quick start guide
└── ARCHITECTURE.md                   # This file
```

## Data Flow

### 1. YouTube Sync Flow

```
User clicks "Sync Videos"
  ↓
SyncButton component
  ↓
POST /api/videos/sync
  ↓
YouTubeAPI class (lib/youtube.ts)
  ├─→ Fetch playlist videos from YouTube API
  ├─→ Get video details (title, description, etc.)
  ├─→ Fetch transcripts (optional)
  └─→ Return video data
  ↓
Prisma ORM (lib/prisma.ts)
  ├─→ Upsert videos to MySQL
  └─→ Log sync results
  ↓
Response to client
  ↓
SyncButton shows success/error
```

### 2. Search Flow

```
User enters search query
  ↓
SearchInterface component
  ↓
GET /api/videos/search?q=keyword
  ↓
Search API (app/api/videos/search/route.ts)
  ├─→ Try MySQL FULLTEXT search
  ├─→ Fallback to LIKE search if needed
  └─→ Generate snippets with highlights
  ↓
Prisma ORM queries MySQL
  ↓
Response with results
  ↓
SearchInterface renders video cards
```

## Key Components

### Backend Layer

#### **1. YouTube API Integration** (`lib/youtube.ts`)

**Responsibilities:**
- Authenticate with YouTube Data API v3
- Fetch videos from playlists (Watch Later, Liked, custom)
- Get video metadata (title, description, tags, etc.)
- Handle pagination for large playlists
- Error handling and rate limiting

**Key Classes:**
- `YouTubeAPI`: Main API wrapper class
  - `getPlaylistVideos()`: Fetch all videos from a playlist
  - `getVideoDetails()`: Get detailed info for specific videos
  - `getWatchLaterPlaylistId()`: Get user's Watch Later playlist
  - `getLikedVideosPlaylistId()`: Get user's Liked Videos playlist

**Key Functions:**
- `getVideoTranscript()`: Fetch video captions/transcript
- `parseDuration()`: Convert ISO 8601 duration to readable format

#### **2. Prisma Database Layer** (`lib/prisma.ts`)

**Responsibilities:**
- Provide singleton Prisma client instance
- Prevent multiple instances in development
- Configure logging based on environment

**Pattern Used:**
- Singleton pattern with global caching
- Different log levels for dev/prod

#### **3. Sync API** (`app/api/videos/sync/route.ts`)

**Responsibilities:**
- Handle POST requests to sync YouTube videos
- Create sync logs for tracking
- Process videos in batches
- Upsert videos to database
- Handle errors gracefully

**Features:**
- Configurable sync options (source, maxVideos, etc.)
- Progress tracking with SyncLog model
- Partial success handling (continues on errors)
- GET endpoint for sync history

#### **4. Search API** (`app/api/videos/search/route.ts`)

**Responsibilities:**
- Handle GET requests for video search
- Perform FULLTEXT or LIKE-based search
- Generate highlighted snippets
- Support pagination and filtering
- Sort by relevance, date, or title

**Search Strategy:**
1. Try MySQL FULLTEXT search (fast, for large datasets)
2. Fallback to LIKE search if FULLTEXT fails
3. Generate snippets showing keyword context
4. Return paginated results with metadata

**Query Optimization:**
- Uses FULLTEXT indexes for performance
- Supports BOOLEAN MODE for complex queries
- Includes relevance scoring

### Frontend Layer

#### **1. Home Page** (`app/page.tsx`)

**Responsibilities:**
- Root page component
- Layout with header and sync button
- Suspense boundary for search interface

**Features:**
- Responsive design with Tailwind
- Dark mode support
- Loading states

#### **2. SearchInterface Component** (`components/SearchInterface.tsx`)

**Responsibilities:**
- Render search input and results
- Handle search form submission
- Display video cards with metadata
- Show loading and error states

**State Management:**
- `query`: Current search term
- `results`: Array of video results
- `isLoading`: Loading state
- `error`: Error message
- `total`: Total result count
- `hasSearched`: Whether user has searched

**Features:**
- Real-time search on submit
- Video cards with thumbnails
- Highlighted snippets in results
- Transcript snippet display
- Empty states and error handling

#### **3. SyncButton Component** (`components/SyncButton.tsx`)

**Responsibilities:**
- Trigger YouTube sync
- Show sync progress
- Display sync results

**State Management:**
- `isSyncing`: Sync in progress
- `syncResult`: Result of last sync
- `error`: Error message

**Features:**
- One-click sync
- Loading spinner during sync
- Success/error notifications
- Configurable sync options

### Database Layer

#### **Prisma Schema** (`prisma/schema.prisma`)

**Models:**

1. **Video**: Main video storage
   - Fields: youtubeId, title, description, channelTitle, tags, publishedAt, transcript, etc.
   - Indexes: FULLTEXT on title/description/transcript, B-tree on publishedAt/channelTitle
   - Constraints: Unique on youtubeId

2. **Playlist** (Optional): Playlist metadata
   - Fields: youtubeId, title, description, videoCount, lastSyncedAt
   - Relationships: Many-to-many with Video via PlaylistVideo

3. **PlaylistVideo** (Optional): Join table
   - Fields: playlistId, videoId, position, addedAt
   - Constraints: Unique on [playlistId, videoId]

4. **SyncLog**: Sync history tracking
   - Fields: type, status, videosAdded, videosUpdated, errorMessage, startedAt, completedAt
   - Used for debugging and monitoring

**Index Strategy:**

```sql
-- FULLTEXT indexes for fast search
FULLTEXT INDEX (title, description, transcript)
FULLTEXT INDEX (title)
FULLTEXT INDEX (description)
FULLTEXT INDEX (transcript)

-- B-tree indexes for sorting/filtering
INDEX (publishedAt)
INDEX (channelTitle)
INDEX (youtubeId) -- Unique constraint
```

## Type System

### **Core Types** (`lib/types.ts`)

**YouTube API Types:**
- `YouTubeVideo`: Video data from YouTube API
- `YouTubePlaylistItem`: Playlist item from YouTube API
- `YouTubePlaylistResponse`: Paginated playlist response
- `YouTubeVideoResponse`: Video details response

**Transcript Types:**
- `TranscriptSegment`: Individual caption segment
- `VideoTranscript`: Full video transcript with segments

**Application Types:**
- `VideoSearchResult`: Search result with snippets
- `SearchParams`: Search query parameters
- `SearchResponse`: Paginated search response
- `SyncResult`: Sync operation result
- `SyncOptions`: Sync configuration options

## Performance Considerations

### **Search Optimization**

1. **FULLTEXT Indexes**: MySQL FULLTEXT indexes provide O(log n) search performance
2. **Index Strategy**: Separate indexes on title, description, transcript for targeted searches
3. **Query Optimization**: BOOLEAN MODE allows complex queries (+word, -word, "exact phrase")
4. **Pagination**: Limits result set to prevent memory issues
5. **Fallback**: LIKE search as fallback maintains functionality if FULLTEXT fails

### **Sync Optimization**

1. **Batching**: Fetch video details 50 at a time (YouTube API limit)
2. **Pagination**: Handle large playlists with automatic pagination
3. **Upsert Strategy**: Use Prisma upsert to avoid duplicates
4. **Error Isolation**: Continue syncing even if individual videos fail
5. **Optional Transcripts**: Transcripts can be disabled for faster sync

### **Database Optimization**

1. **Connection Pooling**: Prisma manages connection pool
2. **Prepared Statements**: Prisma uses prepared statements for security and performance
3. **Indexes**: Strategic indexes on frequently queried fields
4. **Text Fields**: Use appropriate MySQL text types (VARCHAR, TEXT, LONGTEXT)

### **Frontend Optimization**

1. **React Server Components**: Default to server components where possible
2. **Client Components**: Only use 'use client' for interactive components
3. **Suspense Boundaries**: Show loading states during data fetching
4. **Optimistic Updates**: Could add optimistic UI updates for better UX

## Security Considerations

### **API Key Management**

- Environment variables for sensitive data
- Never commit `.env` to version control
- Use `.env.example` as template

### **Database Security**

- Parameterized queries via Prisma (prevents SQL injection)
- Input validation on all API endpoints
- Connection string security (SSL in production)

### **YouTube API**

- OAuth scopes limited to read-only (`youtube.readonly`)
- API key restrictions (HTTP referrers, IP addresses)
- Rate limiting handled by YouTube API

### **Next.js Security**

- CSRF protection built into Next.js
- Server-side rendering prevents XSS
- Content Security Policy recommended for production

## Scalability Considerations

### **Current Limitations**

- Single-user focused (no multi-tenancy)
- Sync is synchronous (blocks during large syncs)
- No caching layer (could add Redis)
- No background jobs (could add queue system)

### **Scaling Strategies**

1. **Horizontal Scaling**:
   - Deploy multiple Next.js instances behind load balancer
   - Use managed MySQL with read replicas

2. **Caching**:
   - Add Redis for search result caching
   - Cache YouTube API responses

3. **Background Jobs**:
   - Use job queue (BullMQ, etc.) for sync operations
   - Process transcripts asynchronously

4. **Database Sharding**:
   - Partition videos by channel or date
   - Use database-specific sharding if needed

5. **Search Improvements**:
   - Consider Elasticsearch for advanced search
   - Implement search result caching

## Future Enhancements

### **Planned Features**

- [ ] OAuth flow UI (not just access token in .env)
- [ ] Multi-playlist support in UI
- [ ] Advanced search filters (date range, channel, duration)
- [ ] Video tagging and categorization
- [ ] Export search results (CSV, JSON)
- [ ] Sync scheduling (cron jobs)
- [ ] Search analytics and trending searches
- [ ] Video notes and annotations

### **Technical Improvements**

- [ ] Add Redis caching layer
- [ ] Implement background job queue
- [ ] Add comprehensive test suite
- [ ] Set up CI/CD pipeline
- [ ] Add monitoring and alerting
- [ ] Implement rate limiting
- [ ] Add API versioning
- [ ] GraphQL API option

## Development Workflow

### **Local Development**

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env

# Generate Prisma client
npx prisma generate

# Push schema to database
npx prisma db push

# Start dev server
npm run dev
```

### **Database Management**

```bash
# View database in Prisma Studio
npx prisma studio

# Reset database (WARNING: deletes all data)
npx prisma db push --force-reset

# Generate migration
npx prisma migrate dev --name migration_name
```

### **Code Quality**

```bash
# Run type checking
npx tsc --noEmit

# Run linter
npm run lint

# Format code (if prettier is added)
npx prettier --write .
```

## Deployment Checklist

- [ ] Set production DATABASE_URL with SSL
- [ ] Add YouTube API credentials to production env
- [ ] Set NODE_ENV=production
- [ ] Configure CORS if needed
- [ ] Set up database backups
- [ ] Configure monitoring and logging
- [ ] Set up error tracking (Sentry, etc.)
- [ ] Configure rate limiting
- [ ] Enable HTTPS/SSL
- [ ] Set up CDN for static assets
- [ ] Configure environment-specific settings

## Resources

- **Next.js Docs**: https://nextjs.org/docs
- **Prisma Docs**: https://www.prisma.io/docs
- **YouTube API Docs**: https://developers.google.com/youtube/v3
- **MySQL FULLTEXT**: https://dev.mysql.com/doc/refman/8.0/en/fulltext-search.html
- **Tailwind CSS**: https://tailwindcss.com/docs
