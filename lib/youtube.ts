import type {
  YouTubePlaylistResponse,
  YouTubeVideoResponse,
  YouTubeVideo,
  TranscriptSegment,
} from './types'

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3'

export class YouTubeAPI {
  private apiKey: string
  private accessToken?: string

  constructor(apiKey?: string, accessToken?: string) {
    this.apiKey = apiKey || process.env.YOUTUBE_API_KEY || ''
    this.accessToken = accessToken || process.env.YOUTUBE_ACCESS_TOKEN
  }

  private async fetch(endpoint: string, params: Record<string, string>) {
    const url = new URL(`${YOUTUBE_API_BASE}${endpoint}`)

    // Add authentication
    if (this.accessToken) {
      url.searchParams.append('access_token', this.accessToken)
    } else if (this.apiKey) {
      url.searchParams.append('key', this.apiKey)
    } else {
      throw new Error('No YouTube API credentials configured')
    }

    // Add other parameters
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value)
    })

    const response = await fetch(url.toString())

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(
        `YouTube API error: ${response.status} - ${error.error?.message || response.statusText}`
      )
    }

    return response.json()
  }

  /**
   * Fetch videos from a playlist (e.g., Watch Later, Liked Videos, or custom playlist)
   */
  async getPlaylistVideos(
    playlistId: string,
    maxResults: number = 50
  ): Promise<YouTubeVideo[]> {
    const allVideos: YouTubeVideo[] = []
    let pageToken: string | undefined

    do {
      const params: Record<string, string> = {
        part: 'snippet',
        playlistId,
        maxResults: Math.min(maxResults, 50).toString(),
      }

      if (pageToken) {
        params.pageToken = pageToken
      }

      const response: YouTubePlaylistResponse = await this.fetch('/playlistItems', params)

      // Extract video IDs
      const videoIds = response.items.map((item) => item.snippet.resourceId.videoId)

      // Fetch full video details
      const videos = await this.getVideoDetails(videoIds)
      allVideos.push(...videos)

      pageToken = response.nextPageToken

      if (allVideos.length >= maxResults) {
        break
      }
    } while (pageToken)

    return allVideos.slice(0, maxResults)
  }

  /**
   * Get detailed information for specific video IDs
   */
  async getVideoDetails(videoIds: string[]): Promise<YouTubeVideo[]> {
    if (videoIds.length === 0) return []

    const allVideos: YouTubeVideo[] = []

    // Process in batches of 50 (YouTube API limit)
    for (let i = 0; i < videoIds.length; i += 50) {
      const batch = videoIds.slice(i, i + 50)

      const response: YouTubeVideoResponse = await this.fetch('/videos', {
        part: 'snippet,contentDetails,statistics',
        id: batch.join(','),
      })

      allVideos.push(...response.items)
    }

    return allVideos
  }

  /**
   * Get the "Watch Later" playlist ID for the authenticated user
   * Requires OAuth with youtube.readonly scope
   */
  async getWatchLaterPlaylistId(): Promise<string> {
    if (!this.accessToken) {
      throw new Error('OAuth access token required for Watch Later playlist')
    }

    const response = await this.fetch('/channels', {
      part: 'contentDetails',
      mine: 'true',
    })

    const watchLaterId = response.items?.[0]?.contentDetails?.relatedPlaylists?.watchLater

    if (!watchLaterId) {
      throw new Error('Could not find Watch Later playlist')
    }

    return watchLaterId
  }

  /**
   * Get the "Liked Videos" playlist ID for the authenticated user
   * Note: Liked Videos playlist ID is usually "LL" + channel ID, but it's better to fetch it
   */
  async getLikedVideosPlaylistId(): Promise<string> {
    if (!this.accessToken) {
      throw new Error('OAuth access token required for Liked Videos')
    }

    const response = await this.fetch('/channels', {
      part: 'contentDetails',
      mine: 'true',
    })

    const likedId = response.items?.[0]?.contentDetails?.relatedPlaylists?.likes

    if (!likedId) {
      throw new Error('Could not find Liked Videos playlist')
    }

    return likedId
  }

  /**
   * Get user's playlists
   */
  async getUserPlaylists(maxResults: number = 50) {
    if (!this.accessToken) {
      throw new Error('OAuth access token required for user playlists')
    }

    const allPlaylists = []
    let pageToken: string | undefined

    do {
      const params: Record<string, string> = {
        part: 'snippet,contentDetails',
        mine: 'true',
        maxResults: Math.min(maxResults, 50).toString(),
      }

      if (pageToken) {
        params.pageToken = pageToken
      }

      const response = await this.fetch('/playlists', params)
      allPlaylists.push(...response.items)

      pageToken = response.nextPageToken

      if (allPlaylists.length >= maxResults) {
        break
      }
    } while (pageToken)

    return allPlaylists.slice(0, maxResults)
  }
}

/**
 * Fetch video transcript/captions
 * Note: YouTube doesn't provide an official API for transcripts
 * This uses the youtube-transcript package or similar approach
 */
export async function getVideoTranscript(videoId: string): Promise<string | null> {
  try {
    // Using youtube-transcript package (install via: npm install youtube-transcript)
    const { YoutubeTranscript } = await import('youtube-transcript')

    const transcript = await YoutubeTranscript.fetchTranscript(videoId)

    if (!transcript || transcript.length === 0) {
      return null
    }

    // Combine all transcript segments into full text
    const fullText = transcript.map((segment: TranscriptSegment) => segment.text).join(' ')

    return fullText
  } catch (error) {
    console.error(`Failed to fetch transcript for video ${videoId}:`, error)
    return null
  }
}

/**
 * Parse ISO 8601 duration to human-readable format
 */
export function parseDuration(duration: string): string {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)

  if (!match) return duration

  const hours = parseInt(match[1] || '0')
  const minutes = parseInt(match[2] || '0')
  const seconds = parseInt(match[3] || '0')

  const parts = []
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}m`)
  if (seconds > 0) parts.push(`${seconds}s`)

  return parts.join(' ') || '0s'
}
