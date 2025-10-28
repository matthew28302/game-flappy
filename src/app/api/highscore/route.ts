import { NextRequest, NextResponse } from 'next/server'

interface HighScore {
  id: string
  name: string
  score: number
  timestamp: string
}

// In-memory storage for demo purposes
// In production, you'd use a database
let highScores: HighScore[] = [
  { id: '1', name: 'Player 1', score: 15, timestamp: new Date().toISOString() },
  { id: '2', name: 'Player 2', score: 12, timestamp: new Date().toISOString() },
  { id: '3', name: 'Player 3', score: 8, timestamp: new Date().toISOString() },
]

export async function GET() {
  try {
    // Sort by score descending and return top 10
    const sortedScores = highScores.sort((a, b) => b.score - a.score).slice(0, 10)
    return NextResponse.json({ success: true, data: sortedScores })
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch high scores' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, score } = body

    if (!name || typeof score !== 'number') {
      return NextResponse.json({ success: false, error: 'Invalid data' }, { status: 400 })
    }

    const newHighScore: HighScore = {
      id: Date.now().toString(),
      name: name.trim().slice(0, 20), // Limit name length
      score,
      timestamp: new Date().toISOString()
    }

    highScores.push(newHighScore)
    
    // Keep only top 100 scores
    highScores = highScores.sort((a, b) => b.score - a.score).slice(0, 100)

    return NextResponse.json({ success: true, data: newHighScore })
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to save high score' }, { status: 500 })
  }
}