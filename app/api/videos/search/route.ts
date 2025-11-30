import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { SearchResponse, VideoSearchResult } from '@/lib/types'

export const dynamic = 'force-dynamic'

/**
 * GET /api/videos/search?q=keyword&page=1&limit=20&sortBy=relevance&channel=ChannelName
 * Search videos by keyword in title, description, and transcript
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const query = searchParams.get('q') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100)
    const sortBy = (searchParams.get('sortBy') || 'relevance') as
      | 'relevance'
      | 'date'
      | 'title'
    const channel = searchParams.get('channel') || undefined

    console.log('Search request:', { query, page, limit, sortBy, channel })

    if (!query.trim()) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      )
    }

    const skip = (page - 1) * limit

    // Build where clause
    const whereClause: any = {}

    if (channel) {
      whereClause.channelTitle = {
        contains: channel,
      }
    }

    // Use Prisma ORM for simpler, more reliable search
    let results: VideoSearchResult[] = []
    let total = 0

    // Build where clause
    if (channel) {
      whereClause.channelTitle = { contains: channel }
    }

    whereClause.OR = [
      { title: { contains: query } },
      { description: { contains: query } },
      { transcript: { contains: query } },
    ]

    try {
      const [videos, count] = await Promise.all([
        prisma.video.findMany({
          where: whereClause,
          select: {
            id: true,
            youtubeId: true,
            title: true,
            description: true,
            channelTitle: true,
            publishedAt: true,
            thumbnailUrl: true,
            duration: true,
            transcript: true,
          },
          orderBy:
            sortBy === 'date'
              ? { publishedAt: 'desc' }
              : sortBy === 'title'
                ? { title: 'asc' }
                : { publishedAt: 'desc' },
          skip,
          take: limit,
        }),
        prisma.video.count({ where: whereClause }),
      ])

      // Convert BigInt to Number for JSON serialization
      total = Number(count)

      results = videos.map((video) => ({
        ...video,
        snippets: generateSnippets(video, query),
      }))
    } catch (error) {
      console.error('Search error:', error)
      throw error
    }

    const response: SearchResponse = {
      results,
      total,
      page,
      limit,
      hasMore: skip + results.length < total,
    }

    console.log('Search response:', {
      query,
      resultsCount: results.length,
      total,
      page,
    })

    return NextResponse.json(response)
  } catch (error) {
    console.error('Search error:', error)

    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Search failed' },
      { status: 500 }
    )
  }
}

/**
 * Generate text snippets showing where the search term appears
 */
function generateSnippets(
  video: any,
  query: string
): {
  title?: string
  description?: string
  transcript?: string
} {
  const snippets: any = {}
  const queryLower = query.toLowerCase()
  const snippetLength = 150

  // Check title
  if (video.title && video.title.toLowerCase().includes(queryLower)) {
    snippets.title = highlightText(video.title, query)
  }

  // Check description
  if (video.description && video.description.toLowerCase().includes(queryLower)) {
    snippets.description = extractSnippet(video.description, query, snippetLength)
  }

  // Check transcript
  if (video.transcript && video.transcript.toLowerCase().includes(queryLower)) {
    snippets.transcript = extractSnippet(video.transcript, query, snippetLength)
  }

  return snippets
}

/**
 * Extract a snippet of text around the search term
 */
function extractSnippet(text: string, query: string, maxLength: number): string {
  const index = text.toLowerCase().indexOf(query.toLowerCase())

  if (index === -1) return text.substring(0, maxLength) + '...'

  const start = Math.max(0, index - Math.floor(maxLength / 2))
  const end = Math.min(text.length, start + maxLength)

  let snippet = text.substring(start, end)

  if (start > 0) snippet = '...' + snippet
  if (end < text.length) snippet = snippet + '...'

  return highlightText(snippet, query)
}

/**
 * Highlight search term in text (using markdown bold)
 */
function highlightText(text: string, query: string): string {
  const regex = new RegExp(`(${escapeRegex(query)})`, 'gi')
  return text.replace(regex, '**$1**')
}

/**
 * Escape special regex characters
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
