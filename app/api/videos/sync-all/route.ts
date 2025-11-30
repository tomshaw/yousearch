import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { YouTubeAPI, getVideoTranscript } from '@/lib/youtube'

export const dynamic = 'force-dynamic'
export const maxDuration = 300 // 5 minutes

interface SyncAllResult {
  success: boolean
  playlistsProcessed: number
  totalVideosAdded: number
  totalVideosUpdated: number
  errors: string[]
  duration: number
  playlists: Array<{
    title: string
    videoCount: number
    status: 'success' | 'error'
  }>
}

/**
 * POST /api/videos/sync-all
 * Synchronize ALL user playlists and their videos
 *
 * Body:
 * - fetchTranscripts?: boolean (default: false)
 * - maxPlaylistsPerRun?: number (default: unlimited)
 * - maxVideosPerPlaylist?: number (default: unlimited)
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now()

  try {
    const body = await request.json().catch(() => ({}))
    const {
      fetchTranscripts = false,
      maxPlaylistsPerRun = 0, // 0 = unlimited
      maxVideosPerPlaylist = 0, // 0 = unlimited
    } = body

    console.log('Starting sync-all operation...')

    // Initialize YouTube API
    const youtube = new YouTubeAPI()

    // Create sync log
    const syncLog = await prisma.syncLog.create({
      data: {
        type: 'all_playlists',
        status: 'in_progress',
      },
    })

    const errors: string[] = []
    let totalVideosAdded = 0
    let totalVideosUpdated = 0
    const playlistResults: Array<{
      title: string
      videoCount: number
      status: 'success' | 'error'
    }> = []

    try {
      // Fetch all user playlists
      console.log('Fetching user playlists...')
      const userPlaylists = await youtube.getUserPlaylists(
        maxPlaylistsPerRun > 0 ? maxPlaylistsPerRun : 9999
      )

      console.log(`Found ${userPlaylists.length} playlists`)

      // Process each playlist
      for (let i = 0; i < userPlaylists.length; i++) {
        const ytPlaylist = userPlaylists[i]
        console.log(
          `Processing playlist ${i + 1}/${userPlaylists.length}: ${ytPlaylist.snippet.title}`
        )

        try {
          // Upsert playlist to database
          const playlist = await prisma.playlist.upsert({
            where: { youtubeId: ytPlaylist.id },
            update: {
              title: ytPlaylist.snippet.title,
              description: ytPlaylist.snippet.description || null,
              thumbnailUrl:
                ytPlaylist.snippet.thumbnails?.high?.url ||
                ytPlaylist.snippet.thumbnails?.default?.url ||
                null,
              videoCount: ytPlaylist.contentDetails?.itemCount || 0,
              lastSyncedAt: new Date(),
            },
            create: {
              youtubeId: ytPlaylist.id,
              title: ytPlaylist.snippet.title,
              description: ytPlaylist.snippet.description || null,
              thumbnailUrl:
                ytPlaylist.snippet.thumbnails?.high?.url ||
                ytPlaylist.snippet.thumbnails?.default?.url ||
                null,
              videoCount: ytPlaylist.contentDetails?.itemCount || 0,
              lastSyncedAt: new Date(),
            },
          })

          // Fetch videos from this playlist
          const maxVideos = maxVideosPerPlaylist > 0 ? maxVideosPerPlaylist : 9999
          const youtubeVideos = await youtube.getPlaylistVideos(ytPlaylist.id, maxVideos)

          console.log(`  Found ${youtubeVideos.length} videos in playlist`)

          let playlistVideosAdded = 0
          let playlistVideosUpdated = 0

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
                  console.warn(`Could not fetch transcript for ${ytVideo.id}`)
                }
              }

              // Upsert video to database
              const existingVideo = await prisma.video.findUnique({
                where: { youtubeId: ytVideo.id },
              })

              const video = await prisma.video.upsert({
                where: { youtubeId: ytVideo.id },
                update: {
                  ...videoData,
                  transcript: transcript || existingVideo?.transcript || null,
                },
                create: {
                  ...videoData,
                  transcript,
                },
              })

              if (existingVideo) {
                playlistVideosUpdated++
              } else {
                playlistVideosAdded++
              }

              // Link video to playlist
              await prisma.playlistVideo.upsert({
                where: {
                  playlistId_videoId: {
                    playlistId: playlist.id,
                    videoId: video.id,
                  },
                },
                update: {},
                create: {
                  playlistId: playlist.id,
                  videoId: video.id,
                  position: 0,
                },
              })
            } catch (error) {
              const message = `Error processing video ${ytVideo.id}: ${error instanceof Error ? error.message : 'Unknown'}`
              console.error(message)
              errors.push(message)
            }
          }

          totalVideosAdded += playlistVideosAdded
          totalVideosUpdated += playlistVideosUpdated

          playlistResults.push({
            title: ytPlaylist.snippet.title,
            videoCount: youtubeVideos.length,
            status: 'success',
          })

          console.log(
            `  ✓ Playlist synced: +${playlistVideosAdded} new, ~${playlistVideosUpdated} updated`
          )
        } catch (error) {
          const message = `Error processing playlist ${ytPlaylist.snippet.title}: ${error instanceof Error ? error.message : 'Unknown'}`
          console.error(message)
          errors.push(message)

          playlistResults.push({
            title: ytPlaylist.snippet.title,
            videoCount: 0,
            status: 'error',
          })
        }
      }

      // Update sync log with success
      await prisma.syncLog.update({
        where: { id: syncLog.id },
        data: {
          status: errors.length > 0 ? 'partial' : 'success',
          videosAdded: totalVideosAdded,
          videosUpdated: totalVideosUpdated,
          errorMessage: errors.length > 0 ? errors.join('\n') : null,
          completedAt: new Date(),
        },
      })

      const duration = Date.now() - startTime

      const result: SyncAllResult = {
        success: errors.length === 0,
        playlistsProcessed: userPlaylists.length,
        totalVideosAdded,
        totalVideosUpdated,
        errors,
        duration,
        playlists: playlistResults,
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
    console.error('Sync-all error:', error)

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        duration: Date.now() - startTime,
      },
      { status: 500 }
    )
  }
}
