'use client'

import { useState } from 'react'
import { RefreshCw, Check, AlertCircle, List } from 'lucide-react'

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

export default function SyncAllButton() {
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState<SyncAllResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showDetails, setShowDetails] = useState(false)

  const handleSyncAll = async () => {
    if (!confirm('This will sync ALL your playlists and their videos. This may take several minutes. Continue?')) {
      return
    }

    setIsSyncing(true)
    setError(null)
    setSyncResult(null)

    try {
      const response = await fetch('/api/videos/sync-all', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fetchTranscripts: false, // Set to true if you want transcripts (much slower)
          maxPlaylistsPerRun: 0, // 0 = unlimited, or set a number to limit
          maxVideosPerPlaylist: 0, // 0 = unlimited, or set a number to limit
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: response.statusText }))
        throw new Error(errorData.error || `Sync failed: ${response.statusText}`)
      }

      const result: SyncAllResult = await response.json()
      setSyncResult(result)

      if (!result.success) {
        setError(result.errors.join(', '))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed')
    } finally {
      setIsSyncing(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        onClick={handleSyncAll}
        disabled={isSyncing}
        className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-blue-400 disabled:to-purple-400 text-white rounded-lg font-medium transition-all shadow-lg disabled:cursor-not-allowed"
      >
        <RefreshCw className={`h-5 w-5 ${isSyncing ? 'animate-spin' : ''}`} />
        {isSyncing ? 'Syncing All Playlists...' : 'Sync All Playlists'}
      </button>

      {syncResult && (
        <div className="w-full max-w-md">
          <div
            className={`flex items-start gap-2 px-4 py-3 rounded-lg text-sm ${
              syncResult.success
                ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200'
                : 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200'
            }`}
          >
            {syncResult.success ? (
              <Check className="h-5 w-5 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <div className="font-semibold mb-1">
                Synced {syncResult.playlistsProcessed} playlists
              </div>
              <div className="text-xs space-y-0.5">
                <div>✓ {syncResult.totalVideosAdded} new videos added</div>
                <div>~ {syncResult.totalVideosUpdated} videos updated</div>
                <div>⏱ Completed in {Math.round(syncResult.duration / 1000)}s</div>
              </div>
              {syncResult.playlists.length > 0 && (
                <button
                  onClick={() => setShowDetails(!showDetails)}
                  className="mt-2 text-xs underline hover:no-underline flex items-center gap-1"
                >
                  <List className="h-3 w-3" />
                  {showDetails ? 'Hide' : 'Show'} playlist details
                </button>
              )}
            </div>
          </div>

          {showDetails && (
            <div className="mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-3 max-h-64 overflow-y-auto">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Playlist Details:
              </div>
              <div className="space-y-1">
                {syncResult.playlists.map((playlist, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-700 last:border-0"
                  >
                    <span className="text-slate-700 dark:text-slate-300 truncate flex-1">
                      {playlist.title}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 ml-2 flex items-center gap-2">
                      <span>{playlist.videoCount} videos</span>
                      {playlist.status === 'success' ? (
                        <Check className="h-3 w-3 text-green-600" />
                      ) : (
                        <AlertCircle className="h-3 w-3 text-red-600" />
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 px-3 py-1 bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200 rounded-lg text-sm max-w-md">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span className="truncate">{error}</span>
        </div>
      )}

      {isSyncing && (
        <div className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
          This may take several minutes depending on how many playlists and videos you have...
        </div>
      )}
    </div>
  )
}
