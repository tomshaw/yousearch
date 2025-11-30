// YouTube API Response Types

export interface YouTubeVideo {
  id: string
  snippet: {
    title: string
    description: string
    channelTitle: string
    tags?: string[]
    publishedAt: string
    thumbnails: {
      default?: { url: string }
      medium?: { url: string }
      high?: { url: string }
      standard?: { url: string }
      maxres?: { url: string }
    }
  }
  contentDetails?: {
    duration: string
  }
  statistics?: {
    viewCount: string
    likeCount: string
  }
}

export interface YouTubePlaylistItem {
  id: string
  snippet: {
    resourceId: {
      videoId: string
    }
    title: string
    description: string
    channelTitle: string
    publishedAt: string
    thumbnails: {
      default?: { url: string }
      medium?: { url: string }
      high?: { url: string }
    }
  }
}

export interface YouTubePlaylistResponse {
  items: YouTubePlaylistItem[]
  nextPageToken?: string
  pageInfo: {
    totalResults: number
    resultsPerPage: number
  }
}

export interface YouTubeVideoResponse {
  items: YouTubeVideo[]
  nextPageToken?: string
}

// Transcript Types

export interface TranscriptSegment {
  text: string
  start: number
  duration: number
}

export interface VideoTranscript {
  videoId: string
  segments: TranscriptSegment[]
  fullText: string
}

// Application Types

export interface VideoSearchResult {
  id: string
  youtubeId: string
  title: string
  description: string | null
  channelTitle: string
  publishedAt: Date
  thumbnailUrl: string | null
  duration: string | null
  transcript: string | null
  snippets?: {
    title?: string
    description?: string
    transcript?: string
  }
  relevanceScore?: number
}

export interface SearchParams {
  query: string
  page?: number
  limit?: number
  sortBy?: 'relevance' | 'date' | 'title'
  channel?: string
}

export interface SearchResponse {
  results: VideoSearchResult[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface SyncResult {
  success: boolean
  videosAdded: number
  videosUpdated: number
  errors: string[]
  duration: number
}

export interface SyncOptions {
  playlistId?: string
  fetchTranscripts?: boolean
  maxVideos?: number
  updateExisting?: boolean
}
