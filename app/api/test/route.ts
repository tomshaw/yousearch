import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Test database connection
    await prisma.$connect()

    // Test query
    const videoCount = await prisma.video.count()

    return NextResponse.json({
      success: true,
      database: 'connected',
      videoCount,
      env: {
        hasDatabaseUrl: !!process.env.DATABASE_URL,
        hasYouTubeApiKey: !!process.env.YOUTUBE_API_KEY,
        hasAccessToken: !!process.env.YOUTUBE_ACCESS_TOKEN,
        nodeEnv: process.env.NODE_ENV,
      }
    })
  } catch (error) {
    console.error('Test endpoint error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    }, { status: 500 })
  }
}
