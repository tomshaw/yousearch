import { Suspense } from 'react'
import SearchInterface from '@/components/SearchInterface'
import SyncAllButton from '@/components/SyncAllButton'

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <header className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">
                YouSearch
              </h1>
              <p className="text-slate-600 dark:text-slate-400">
                Search across all your YouTube playlists and saved videos
              </p>
            </div>
            <SyncAllButton />
          </div>
        </header>

        <Suspense
          fallback={
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          }
        >
          <SearchInterface />
        </Suspense>
      </div>
    </main>
  )
}
