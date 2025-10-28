'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Volume2, VolumeX, RotateCcw, Trophy, Medal, Crown } from 'lucide-react'

interface Pipe {
  x: number
  height: number
  passed: boolean
}

interface HighScore {
  id: string
  name: string
  score: number
  timestamp: string
}

interface GameState {
  birdY: number
  birdVelocity: number
  pipes: Pipe[]
  score: number
  gameOver: boolean
  gameStarted: boolean
  highScore: number
}

export default function FlappyBirdGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const requestRef = useRef<number | undefined>(undefined)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [gameState, setGameState] = useState<GameState>({
    birdY: 250,
    birdVelocity: 0,
    pipes: [],
    score: 0,
    gameOver: false,
    gameStarted: false,
    highScore: 0
  })

  // Game constants
  const GRAVITY = 0.5
  const JUMP_STRENGTH = -8
  const PIPE_WIDTH = 60
  const PIPE_GAP = 150
  const PIPE_SPEED = 3
  const BIRD_SIZE = 30
  const CANVAS_WIDTH = 800
  const CANVAS_HEIGHT = 500

  // Load high score from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('flappyBirdHighScore')
    if (saved) {
      setGameState(prev => ({ ...prev, highScore: parseInt(saved) }))
    }
  }, [])

  // Generate random pipe
  const generatePipe = useCallback((): Pipe => {
    const minHeight = 50
    const maxHeight = CANVAS_HEIGHT - PIPE_GAP - minHeight
    const height = Math.random() * (maxHeight - minHeight) + minHeight
    return {
      x: CANVAS_WIDTH,
      height,
      passed: false
    }
  }, [])

  // Reset game
  const resetGame = useCallback(() => {
    setGameState(prev => ({
      birdY: 250,
      birdVelocity: 0,
      pipes: [],
      score: 0,
      gameOver: false,
      gameStarted: true,
      highScore: prev.highScore
    }))
  }, [])

  // Jump function
  const jump = useCallback(() => {
    if (!gameState.gameStarted || gameState.gameOver) {
      resetGame()
    } else {
      setGameState(prev => ({
        ...prev,
        birdVelocity: JUMP_STRENGTH
      }))
    }
  }, [gameState.gameStarted, gameState.gameOver, resetGame])

  // Handle keyboard input
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        jump()
      }
    }
    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [jump])

  // Game loop
  const gameLoop = useCallback(() => {
    if (!gameState.gameStarted || gameState.gameOver) return

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Clear canvas
    ctx.fillStyle = '#87CEEB'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Draw clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
    ctx.beginPath()
    ctx.arc(150, 100, 25, 0, Math.PI * 2)
    ctx.arc(180, 100, 35, 0, Math.PI * 2)
    ctx.arc(210, 100, 25, 0, Math.PI * 2)
    ctx.fill()

    ctx.beginPath()
    ctx.arc(550, 150, 20, 0, Math.PI * 2)
    ctx.arc(575, 150, 30, 0, Math.PI * 2)
    ctx.arc(600, 150, 20, 0, Math.PI * 2)
    ctx.fill()

    // Update bird physics
    setGameState(prev => {
      let newBirdY = prev.birdY + prev.birdVelocity
      let newBirdVelocity = prev.birdVelocity + GRAVITY
      let newPipes = [...prev.pipes]
      let newScore = prev.score
      let newGameOver = false

      // Check boundaries
      if (newBirdY < 0 || newBirdY > CANVAS_HEIGHT - BIRD_SIZE) {
        newGameOver = true
      }

      // Update pipes
      newPipes = newPipes.map(pipe => ({
        ...pipe,
        x: pipe.x - PIPE_SPEED
      })).filter(pipe => pipe.x > -PIPE_WIDTH)

      // Add new pipes
      if (newPipes.length === 0 || newPipes[newPipes.length - 1].x < CANVAS_WIDTH - 300) {
        newPipes.push(generatePipe())
      }

      // Check collisions and scoring
      newPipes.forEach(pipe => {
        // Check if bird passed the pipe
        if (!pipe.passed && pipe.x + PIPE_WIDTH < 100) {
          pipe.passed = true
          newScore++
        }

        // Check collision with pipes
        if (
          100 < pipe.x + PIPE_WIDTH &&
          100 + BIRD_SIZE > pipe.x &&
          (newBirdY < pipe.height || newBirdY + BIRD_SIZE > pipe.height + PIPE_GAP)
        ) {
          newGameOver = true
        }
      })

      // Update high score
      let newHighScore = prev.highScore
      if (newScore > prev.highScore) {
        newHighScore = newScore
        localStorage.setItem('flappyBirdHighScore', newHighScore.toString())
      }

      return {
        ...prev,
        birdY: newBirdY,
        birdVelocity: newBirdVelocity,
        pipes: newPipes,
        score: newScore,
        gameOver: newGameOver,
        highScore: newHighScore
      }
    })

    // Draw pipes
    gameState.pipes.forEach(pipe => {
      // Top pipe
      const gradient1 = ctx.createLinearGradient(pipe.x, 0, pipe.x + PIPE_WIDTH, 0)
      gradient1.addColorStop(0, '#228B22')
      gradient1.addColorStop(0.5, '#32CD32')
      gradient1.addColorStop(1, '#228B22')
      ctx.fillStyle = gradient1
      ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.height)
      
      // Top pipe cap
      ctx.fillStyle = '#1F5F1F'
      ctx.fillRect(pipe.x - 5, pipe.height - 30, PIPE_WIDTH + 10, 30)

      // Bottom pipe
      const gradient2 = ctx.createLinearGradient(pipe.x, pipe.height + PIPE_GAP, pipe.x + PIPE_WIDTH, pipe.height + PIPE_GAP)
      gradient2.addColorStop(0, '#228B22')
      gradient2.addColorStop(0.5, '#32CD32')
      gradient2.addColorStop(1, '#228B22')
      ctx.fillStyle = gradient2
      ctx.fillRect(pipe.x, pipe.height + PIPE_GAP, PIPE_WIDTH, CANVAS_HEIGHT - pipe.height - PIPE_GAP)
      
      // Bottom pipe cap
      ctx.fillStyle = '#1F5F1F'
      ctx.fillRect(pipe.x - 5, pipe.height + PIPE_GAP, PIPE_WIDTH + 10, 30)
    })

    // Draw bird
    ctx.save()
    ctx.translate(100 + BIRD_SIZE / 2, gameState.birdY + BIRD_SIZE / 2)
    ctx.rotate(Math.min(Math.max(gameState.birdVelocity * 0.05, -0.5), 0.5))
    
    // Bird body
    const birdGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, BIRD_SIZE / 2)
    birdGradient.addColorStop(0, '#FFD700')
    birdGradient.addColorStop(1, '#FFA500')
    ctx.fillStyle = birdGradient
    ctx.beginPath()
    ctx.arc(0, 0, BIRD_SIZE / 2, 0, Math.PI * 2)
    ctx.fill()
    
    // Bird eye
    ctx.fillStyle = 'white'
    ctx.beginPath()
    ctx.arc(8, -5, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'black'
    ctx.beginPath()
    ctx.arc(10, -5, 3, 0, Math.PI * 2)
    ctx.fill()
    
    // Bird beak
    ctx.fillStyle = '#FF6347'
    ctx.beginPath()
    ctx.moveTo(12, 0)
    ctx.lineTo(20, 3)
    ctx.lineTo(12, 6)
    ctx.closePath()
    ctx.fill()
    
    // Bird wing
    ctx.fillStyle = '#FF8C00'
    ctx.beginPath()
    ctx.ellipse(-5, 2, 8, 12, Math.PI / 6, 0, Math.PI * 2)
    ctx.fill()
    
    ctx.restore()

    // Draw ground
    const groundGradient = ctx.createLinearGradient(0, CANVAS_HEIGHT - 20, 0, CANVAS_HEIGHT)
    groundGradient.addColorStop(0, '#8B4513')
    groundGradient.addColorStop(1, '#654321')
    ctx.fillStyle = groundGradient
    ctx.fillRect(0, CANVAS_HEIGHT - 20, CANVAS_WIDTH, 20)

    // Draw grass
    ctx.fillStyle = '#228B22'
    ctx.fillRect(0, CANVAS_HEIGHT - 25, CANVAS_WIDTH, 5)

  }, [gameState, generatePipe])

  // Animation loop
  useEffect(() => {
    const animate = () => {
      gameLoop()
      requestRef.current = requestAnimationFrame(animate)
    }
    requestRef.current = requestAnimationFrame(animate)
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current)
      }
    }
  }, [gameLoop])

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-400 to-blue-600 flex items-center justify-center p-4">
      <Card className="w-full max-w-4xl p-6 bg-white/95 backdrop-blur-sm shadow-2xl">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">🐦 Flappy Bird</h1>
          <p className="text-gray-600">Nhấn phím cách hoặc nhấp chuột để bay!</p>
        </div>

        <div className="flex justify-between items-center mb-4">
          <div className="flex gap-4">
            <Badge variant="secondary" className="text-lg px-3 py-1">
              Điểm: <span className="font-bold text-primary">{gameState.score}</span>
            </Badge>
            <Badge variant="outline" className="text-lg px-3 py-1">
              <Trophy className="w-4 h-4 mr-1 text-yellow-500" />
              Điểm cao: <span className="font-bold text-yellow-600">{gameState.highScore}</span>
            </Badge>
          </div>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="flex items-center gap-2"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={resetGame}
              className="flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Chơi lại
            </Button>
          </div>
        </div>

        <div className="relative">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onClick={jump}
            className="border-4 border-gray-300 rounded-lg cursor-pointer w-full shadow-inner bg-sky-200"
            style={{ maxWidth: '800px', height: 'auto', aspectRatio: '8/5' }}
          />
          
          {!gameState.gameStarted && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg">
              <div className="text-center text-white">
                <h2 className="text-3xl font-bold mb-4">🐦 Flappy Bird</h2>
                <p className="text-xl mb-6">Nhấn phím cách để bắt đầu!</p>
                <div className="space-y-2 text-sm">
                  <p>🎮 Dùng phím cách hoặc nhấp chuột để bay</p>
                  <p>🚀 Tránh các ống cản</p>
                  <p>🏆 Đạt điểm số cao nhất!</p>
                </div>
              </div>
            </div>
          )}
          
          {gameState.gameOver && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg">
              <div className="text-center text-white bg-black/80 p-8 rounded-xl">
                <h2 className="text-3xl font-bold mb-4">Game Over!</h2>
                <p className="text-2xl mb-2">Điểm: {gameState.score}</p>
                {gameState.score === gameState.highScore && gameState.score > 0 && (
                  <p className="text-xl text-yellow-400 mb-4">🏆 Kỷ lục mới!</p>
                )}
                <Button onClick={resetGame} className="bg-green-500 hover:bg-green-600">
                  Chơi lại
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 text-center text-sm text-gray-600">
          <p>💡 Mẹo: Nhịp nhàng và giữ bình tĩnh là chìa khóa!</p>
        </div>
      </Card>
    </div>
  )
}