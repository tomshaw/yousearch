'use client'

import { useState, useCallback } from 'react'
import { Search, Loader2, ExternalLink, Calendar, User, Clock } from 'lucide-react'
import type { SearchResponse, VideoSearchResult } from '@/lib/types'

export default function SearchInterface() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<VideoSearchResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [total, setTotal] = useState(0)
  const [hasSearched, setHasSearched] = useState(false)

  const handleSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setError('Please enter a search term')
      return
    }

    setIsLoading(true)
    setError(null)
    setHasSearched(true)

    try {
      const params = new URLSearchParams({ q: searchQuery.trim() })
      const response = await fetch(`/api/videos/search?${params}`)

      if (!response.ok) {
        throw new Error(`Search failed: ${response.statusText}`)
      }

      const data: SearchResponse = await response.json()
      setResults(data.results)
      setTotal(data.total)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed')
      setResults([])
      setTotal(0)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleSearch(query)
  }

  return (
    <div className="space-y-6">
      {/* Search Box */}
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 h-5 w-5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos by keyword..."
            className="w-full pl-12 pr-4 py-4 text-lg rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white rounded-lg font-medium transition-colors disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              'Search'
            )}
          </button>
        </div>
      </form>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-200">
          {error}
        </div>
      )}

      {/* Results Count */}
      {hasSearched && !isLoading && (
        <div className="text-slate-600 dark:text-slate-400">
          Found <span className="font-semibold text-slate-900 dark:text-white">{total}</span>{' '}
          {total === 1 ? 'video' : 'videos'}
          {query && (
            <>
              {' '}
              matching <span className="font-semibold">"{query}"</span>
            </>
          )}
        </div>
      )}

      {/* Results List */}
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((video) => (
            <VideoCard key={video.id} video={video} query={query} />
          ))}
        </div>
      )}

      {/* Empty State */}
      {hasSearched && !isLoading && results.length === 0 && !error && (
        <div className="text-center py-12">
          <div className="text-slate-400 dark:text-slate-600 mb-4">
            <Search className="h-16 w-16 mx-auto" />
          </div>
          <h3 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-2">
            No videos found
          </h3>
          <p className="text-slate-500 dark:text-slate-400">
            Try a different search term or sync more videos
          </p>
        </div>
      )}

      {/* Initial State */}
      {!hasSearched && !isLoading && (
        <div className="text-center py-12">
          <div className="text-slate-400 dark:text-slate-600 mb-4">
            <Search className="h-16 w-16 mx-auto" />
          </div>
          <h3 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Start searching your videos
          </h3>
          <p className="text-slate-500 dark:text-slate-400">
            Enter keywords to find videos from your saved collection
          </p>
        </div>
      )}
    </div>
  )
}

function VideoCard({
  video,
  query,
}: {
  video: VideoSearchResult
  query: string
}) {
  const youtubeUrl = `https://www.youtube.com/watch?v=${video.youtubeId}`
  const formattedDate = new Date(video.publishedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

  // Truncate description if no snippet
  const descriptionText =
    video.snippets?.description ||
    (video.description
      ? video.description.length > 200
        ? video.description.substring(0, 200) + '...'
        : video.description
      : 'No description available')

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 hover:shadow-lg transition-shadow">
      <div className="flex gap-4">
        {/* Thumbnail */}
        {video.thumbnailUrl && (
          <div className="flex-shrink-0">
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              className="w-40 h-24 object-cover rounded-lg"
            />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-blue-600 dark:hover:text-blue-400 inline-flex items-center gap-2 group"
            >
              <span
                dangerouslySetInnerHTML={{
                  __html: video.snippets?.title || video.title,
                }}
              />
              <ExternalLink className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
            </a>
          </h3>

          {/* Metadata */}
          <div className="flex flex-wrap gap-4 text-sm text-slate-600 dark:text-slate-400 mb-3">
            <div className="flex items-center gap-1">
              <User className="h-4 w-4" />
              <span>{video.channelTitle}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>{formattedDate}</span>
            </div>
            {video.duration && (
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{video.duration}</span>
              </div>
            )}
          </div>

          {/* Description */}
          <p
            className="text-slate-700 dark:text-slate-300 text-sm mb-2 line-clamp-2"
            dangerouslySetInnerHTML={{ __html: descriptionText }}
          />

          {/* Transcript Snippet */}
          {video.snippets?.transcript && (
            <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <div className="text-xs font-semibold text-blue-800 dark:text-blue-300 mb-1">
                Found in transcript:
              </div>
              <p
                className="text-sm text-blue-900 dark:text-blue-200 italic"
                dangerouslySetInnerHTML={{ __html: video.snippets.transcript }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
