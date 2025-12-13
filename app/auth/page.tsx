'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

function AuthPageContent() {
  const [status, setStatus] = useState<'idle' | 'authorizing' | 'success' | 'error'>('idle')
  const [tokens, setTokens] = useState<{ access_token?: string; refresh_token?: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const searchParams = useSearchParams()

  useEffect(() => {
    const code = searchParams.get('code')
    if (code && status === 'idle') {
      exchangeCodeForTokens(code)
    }
  }, [searchParams, status])

  const exchangeCodeForTokens = async (code: string) => {
    setStatus('authorizing')
    try {
      const response = await fetch('/api/auth/callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })

      if (!response.ok) {
        throw new Error('Failed to exchange code for tokens')
      }

      const data = await response.json()
      setTokens(data)
      setStatus('success')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      setStatus('error')
    }
  }

  const handleAuthorize = () => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
    const redirectUri = encodeURIComponent('http://localhost:3000/auth')
    const scope = encodeURIComponent('https://www.googleapis.com/auth/youtube.readonly')

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`

    window.location.href = authUrl
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white dark:bg-slate-800 rounded-xl shadow-lg p-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">
          YouTube OAuth Setup
        </h1>

        {status === 'idle' && !searchParams.get('code') && (
          <div className="space-y-4">
            <p className="text-slate-600 dark:text-slate-400">
              To access your private YouTube videos (Watch Later, Liked Videos), you need to authorize this app.
            </p>
            <button
              onClick={handleAuthorize}
              className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
            >
              Authorize with Google
            </button>
          </div>
        )}

        {status === 'authorizing' && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-slate-600 dark:text-slate-400">Exchanging authorization code...</p>
          </div>
        )}

        {status === 'success' && tokens && (
          <div className="space-y-4">
            <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <p className="text-green-800 dark:text-green-200 font-semibold mb-2">
                ✓ Authorization successful!
              </p>
              <p className="text-green-700 dark:text-green-300 text-sm">
                Copy these tokens to your .env file:
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Access Token:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={tokens.access_token || ''}
                    className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white rounded border border-slate-300 dark:border-slate-600 font-mono text-sm"
                  />
                  <button
                    onClick={() => navigator.clipboard.writeText(tokens.access_token || '')}
                    className="px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded"
                  >
                    Copy
                  </button>
                </div>
              </div>

              {tokens.refresh_token && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Refresh Token:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={tokens.refresh_token}
                      className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white rounded border border-slate-300 dark:border-slate-600 font-mono text-sm"
                    />
                    <button
                      onClick={() => navigator.clipboard.writeText(tokens.refresh_token || '')}
                      className="px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded"
                    >
                      Copy
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <p className="text-blue-800 dark:text-blue-200 text-sm font-medium mb-2">
                Next Steps:
              </p>
              <ol className="text-blue-700 dark:text-blue-300 text-sm space-y-1 list-decimal list-inside">
                <li>Copy both tokens above</li>
                <li>Open your <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">.env</code> file</li>
                <li>Paste the access token into <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">YOUTUBE_ACCESS_TOKEN</code></li>
                <li>Paste the refresh token into <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">YOUTUBE_REFRESH_TOKEN</code></li>
                <li>Restart your dev server</li>
                <li>Go back to <a href="/" className="underline">home page</a> and click "Sync Videos"</li>
              </ol>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-800 dark:text-red-200 font-semibold mb-2">Error</p>
            <p className="text-red-700 dark:text-red-300 text-sm">{error}</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default function AuthPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    }>
      <AuthPageContent />
    </Suspense>
  )
}
