import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { YouTubeAPI, getVideoTranscript } from '@/lib/youtube'
import type { SyncResult, SyncOptions } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const maxDuration = 300 // 5 minutes for long syncs

/**
 * POST /api/videos/sync
 * Synchronize YouTube videos to the database
 *
 * Body:
 * - playlistId?: string (optional, specific playlist to sync)
 * - fetchTranscripts?: boolean (default: true)
 * - maxVideos?: number (default: 100)
 * - updateExisting?: boolean (default: true)
 * - source?: 'watchLater' | 'liked' | 'playlist' (default: 'watchLater')
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now()

  try {
    const body: SyncOptions & { source?: 'watchLater' | 'liked' | 'playlist' } =
      await request.json().catch(() => ({}))

    const {
      playlistId: providedPlaylistId,
      fetchTranscripts = true,
      maxVideos = 100,
      updateExisting = true,
      source = 'watchLater',
    } = body

    // Initialize YouTube API
    const youtube = new YouTubeAPI()

    // Determine playlist ID to sync
    let playlistId = providedPlaylistId

    if (!playlistId) {
      if (source === 'watchLater') {
        playlistId = await youtube.getWatchLaterPlaylistId()
      } else if (source === 'liked') {
        playlistId = await youtube.getLikedVideosPlaylistId()
      } else {
        return NextResponse.json(
          { error: 'playlistId is required when source is "playlist"' },
          { status: 400 }
        )
      }
    }

    // Create sync log
    const syncLog = await prisma.syncLog.create({
      data: {
        type: source,
        status: 'in_progress',
      },
    })

    const errors: string[] = []
    let videosAdded = 0
    let videosUpdated = 0

    try {
      // Fetch videos from YouTube
      console.log(`Fetching up to ${maxVideos} videos from playlist ${playlistId}...`)
      const youtubeVideos = await youtube.getPlaylistVideos(playlistId, maxVideos)

      console.log(`Found ${youtubeVideos.length} videos. Processing...`)

      // Process each video
      for (const ytVideo of youtubeVideos) {
        try {
          const videoData = {
            youtubeId: ytVideo.id,
            title: ytVideo.snippet.title,
            description: ytVideo.snippet.description || null,
            channelTitle: ytVideo.snippet.channelTitle,
            tags: ytVideo.snippet.tags ? JSON.stringify(ytVideo.snippet.tags) : null,
            publishedAt: new Date(ytVideo.snippet.publishedAt),
            thumbnailUrl:
              ytVideo.snippet.thumbnails.maxres?.url ||
              ytVideo.snippet.thumbnails.high?.url ||
              ytVideo.snippet.thumbnails.medium?.url ||
              ytVideo.snippet.thumbnails.default?.url ||
              null,
            duration: ytVideo.contentDetails?.duration || null,
            viewCount: ytVideo.statistics?.viewCount
              ? parseInt(ytVideo.statistics.viewCount)
              : null,
            likeCount: ytVideo.statistics?.likeCount
              ? parseInt(ytVideo.statistics.likeCount)
              : null,
          }

          // Fetch transcript if enabled
          let transcript: string | null = null
          if (fetchTranscripts) {
            try {
              transcript = await getVideoTranscript(ytVideo.id)
            } catch (error) {
              console.warn(`Could not fetch transcript for ${ytVideo.id}:`, error)
            }
          }

          // Upsert video to database
          const existingVideo = await prisma.video.findUnique({
            where: { youtubeId: ytVideo.id },
          })

          if (existingVideo) {
            if (updateExisting) {
              await prisma.video.update({
                where: { youtubeId: ytVideo.id },
                data: {
                  ...videoData,
                  transcript: transcript || existingVideo.transcript,
                },
              })
              videosUpdated++
            }
          } else {
            await prisma.video.create({
              data: {
                ...videoData,
                transcript,
              },
            })
            videosAdded++
          }
        } catch (error) {
          const message = `Error processing video ${ytVideo.id}: ${error instanceof Error ? error.message : 'Unknown error'}`
          console.error(message)
          errors.push(message)
        }
      }

      // Update sync log with success
      await prisma.syncLog.update({
        where: { id: syncLog.id },
        data: {
          status: errors.length > 0 ? 'partial' : 'success',
          videosAdded,
          videosUpdated,
          errorMessage: errors.length > 0 ? errors.join('\n') : null,
          completedAt: new Date(),
        },
      })

      const duration = Date.now() - startTime

      const result: SyncResult = {
        success: errors.length === 0,
        videosAdded,
        videosUpdated,
        errors,
        duration,
      }

      return NextResponse.json(result)
    } catch (error) {
      // Update sync log with error
      await prisma.syncLog.update({
        where: { id: syncLog.id },
        data: {
          status: 'error',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          completedAt: new Date(),
        },
      })

      throw error
    }
  } catch (error) {
    console.error('Sync error:', error)

    // Provide more detailed error message
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    const errorStack = error instanceof Error ? error.stack : undefined

    console.error('Full error details:', {
      message: errorMessage,
      stack: errorStack,
      env: {
        hasApiKey: !!process.env.YOUTUBE_API_KEY,
        hasAccessToken: !!process.env.YOUTUBE_ACCESS_TOKEN,
      }
    })

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        duration: Date.now() - startTime,
      },
      { status: 500 }
    )
  }
}

/**
 * GET /api/videos/sync
 * Get sync history
 */
export async function GET() {
  try {
    const logs = await prisma.syncLog.findMany({
      orderBy: { startedAt: 'desc' },
      take: 20,
    })

    return NextResponse.json({ logs })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
