/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Play, RotateCcw, Pause, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

// Constants
const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 2;
const MIN_SPEED = 60;

type Point = { x: number; y: number };
type GameState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER';
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const DIRECTIONS: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [snake, setSnake] = useState<Point[]>([]);
  const [food, setFood] = useState<Point>({ x: 15, y: 15 });
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [nextDirection, setNextDirection] = useState<Direction>('RIGHT');
  const [speed, setSpeed] = useState(INITIAL_SPEED);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<number | null>(null);
  const lastUpdateTimeRef = useRef<number>(0);

  // Load high score
  useEffect(() => {
    const saved = localStorage.getItem('neon-snake-high-score');
    if (saved) setHighScore(parseInt(saved, 10));
  }, []);

  // Save high score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('neon-snake-high-score', score.toString());
    }
  }, [score, highScore]);

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Check if food spawned on snake
      const onSnake = currentSnake.some(p => p.x === newFood.x && p.y === newFood.y);
      if (!onSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    const initialSnake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    setSnake(initialSnake);
    setFood(generateFood(initialSnake));
    setDirection('RIGHT');
    setNextDirection('RIGHT');
    setScore(0);
    setSpeed(INITIAL_SPEED);
    setGameState('PLAYING');
    lastUpdateTimeRef.current = performance.now();
  };

  const moveSnake = useCallback(() => {
    setSnake(prevSnake => {
      const currentDir = nextDirection;
      setDirection(currentDir);
      
      const head = prevSnake[0];
      const newHead = {
        x: head.x + DIRECTIONS[currentDir].x,
        y: head.y + DIRECTIONS[currentDir].y,
      };

      // Check wall collision
      if (
        newHead.x < 0 || 
        newHead.x >= GRID_SIZE || 
        newHead.y < 0 || 
        newHead.y >= GRID_SIZE
      ) {
        setGameState('GAMEOVER');
        return prevSnake;
      }

      // Check self collision
      if (prevSnake.some(p => p.x === newHead.x && p.y === newHead.y)) {
        setGameState('GAMEOVER');
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setSpeed(prev => Math.max(MIN_SPEED, prev - SPEED_INCREMENT));
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [food, nextDirection, generateFood]);

  // Game Loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const gameLoop = (timestamp: number) => {
      const elapsed = timestamp - lastUpdateTimeRef.current;

      if (elapsed > speed) {
        moveSnake();
        lastUpdateTimeRef.current = timestamp;
      }

      gameLoopRef.current = requestAnimationFrame(gameLoop);
    };

    gameLoopRef.current = requestAnimationFrame(gameLoop);
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [gameState, speed, moveSnake]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (direction !== 'DOWN') setNextDirection('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (direction !== 'UP') setNextDirection('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (direction !== 'RIGHT') setNextDirection('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (direction !== 'LEFT') setNextDirection('RIGHT');
          break;
        case 'p':
        case 'P':
          if (gameState === 'PLAYING') setGameState('PAUSED');
          else if (gameState === 'PAUSED') setGameState('PLAYING');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, gameState]);

  // Render Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width / GRID_SIZE;

    // Clear canvas
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid lines
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath(); ctx.moveTo(i * size, 0); ctx.lineTo(i * size, canvas.height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * size); ctx.lineTo(canvas.width, i * size); ctx.stroke();
    }

    // Draw snake
    snake.forEach((p, i) => {
      const isHead = i === 0;
      ctx.fillStyle = isHead ? '#22c55e' : '#16a34a';
      
      const padding = 1;
      
      // Shadow for head
      if (isHead) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(34, 197, 94, 0.5)';
      } else {
        ctx.shadowBlur = 0;
      }

      ctx.fillRect(
        p.x * size + padding, 
        p.y * size + padding, 
        size - padding * 2, 
        size - padding * 2
      );

      // Eyes for head
      if (isHead) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'white';
        const eyeSize = size / 8;
        const eyeOffset = size / 4;
        
        let eye1: Point, eye2: Point;
        if (direction === 'UP' || direction === 'DOWN') {
            eye1 = { x: p.x * size + eyeOffset, y: p.y * size + size/2 };
            eye2 = { x: (p.x + 1) * size - eyeOffset, y: p.y * size + size/2 };
        } else {
            eye1 = { x: p.x * size + size/2, y: p.y * size + eyeOffset };
            eye2 = { x: p.x * size + size/2, y: (p.y + 1) * size - eyeOffset };
        }
        
        ctx.beginPath(); ctx.arc(eye1.x, eye1.y, eyeSize, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(eye2.x, eye2.y, eyeSize, 0, Math.PI * 2); ctx.fill();
      }
    });

    // Draw food
    if (gameState !== 'MENU' && gameState !== 'GAMEOVER') {
        const glow = Math.sin(Date.now() / 200) * 0.5 + 0.5;
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#ef4444';
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        const center = { x: (food.x + 0.5) * size, y: (food.y + 0.5) * size };
        ctx.arc(center.x, center.y, size / 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

  }, [snake, food, direction, gameState]);

  const handleManualDirection = (dir: Direction) => {
    const opp: Record<Direction, Direction> = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };
    if (direction !== opp[dir]) setNextDirection(dir);
  };

  const getSpeedPercentage = () => {
    const range = INITIAL_SPEED - MIN_SPEED;
    const current = INITIAL_SPEED - speed;
    return Math.min(100, (current / range) * 100);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#e0e0e0] font-sans flex items-center justify-center p-4 selection:bg-[#22c55e]/30">
      <div className="w-full max-w-5xl aspect-[4/3] bg-[#050505] border-4 border-[#1a1a1a] shadow-inner overflow-hidden p-8 flex flex-col gap-6 relative">
        
        {/* Header */}
        <header className="flex justify-between items-end border-b border-[#333] pb-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tighter text-[#22c55e] drop-shadow-[0_0_8px_rgba(34,197,94,0.6)] uppercase italic">
              Snake Protocol
            </h1>
            <p className="text-xs text-[#666] tracking-[0.2em] font-mono mt-1 uppercase">
              System: {gameState === 'PLAYING' ? 'Active' : 'Standby'} | Core: 60fps
            </p>
          </div>
          <div className="flex gap-8">
            <div className="text-right">
              <p className="text-[10px] text-[#666] uppercase tracking-widest">Current Score</p>
              <p className="text-3xl font-mono font-bold text-[#22c55e] tabular-nums">
                {score.toString().padStart(6, '0')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-[#666] uppercase tracking-widest">Personal Best</p>
              <p className="text-3xl font-mono font-bold text-[#fbbf24] tabular-nums">
                {highScore.toString().padStart(6, '0')}
              </p>
            </div>
          </div>
        </header>

        {/* Main Simulation Area */}
        <div className="flex-1 flex gap-8 min-h-0">
          
          <div className="flex-1 bg-[#0a0a0a] border border-[#222] rounded-lg relative overflow-hidden flex items-center justify-center p-4">
            <div className="w-full h-full relative border border-[#111]">
              <canvas
                ref={canvasRef}
                width={800}
                height={800}
                className="w-full h-full block"
              />
              
              {/* Overlays */}
              <AnimatePresence mode="wait">
                {(gameState === 'MENU' || gameState === 'GAMEOVER') && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md p-8 text-center"
                  >
                    <h2 className={`text-5xl font-black mb-4 tracking-tighter italic ${gameState === 'GAMEOVER' ? 'text-red-500' : 'text-[#22c55e]'}`}>
                      {gameState === 'GAMEOVER' ? 'PROTOCOL CRASHED' : 'PROTOCOL INITIALIZED'}
                    </h2>
                    <p className="text-slate-400 font-mono text-sm mb-8 uppercase tracking-widest max-w-sm">
                      {gameState === 'GAMEOVER' 
                        ? `Integrity breach detected at score ${score}. Rerunning simulation sequence...`
                        : 'Deploying adaptive slither algorithm. Collect data nodes to expand system capacity.'}
                    </p>
                    <button
                      onClick={resetGame}
                      className="group relative px-10 py-4 bg-[#22c55e] text-black font-bold uppercase tracking-widest text-lg rounded-lg hover:bg-[#4ade80] transition-all border-b-4 border-[#166534] active:border-b-0 active:translate-y-1 shadow-[0_0_20px_rgba(34,197,94,0.3)]"
                    >
                      {gameState === 'GAMEOVER' ? 'REINITIATE' : 'EXECUTE START'}
                    </button>
                  </motion.div>
                )}

                {gameState === 'PAUSED' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm"
                  >
                    <div className="w-20 h-20 border-2 border-[#22c55e] rounded-full flex items-center justify-center mb-6 shadow-[0_0_20px_rgba(34,197,94,0.2)]">
                        <Pause className="text-[#22c55e]" size={32} />
                    </div>
                    <h3 className="text-2xl font-bold tracking-[0.2em] mb-8 italic">SIMULATION PAUSED</h3>
                    <button
                      onClick={() => setGameState('PLAYING')}
                      className="px-8 py-3 bg-white text-black font-bold rounded-lg hover:scale-105 active:scale-95 transition-transform"
                    >
                      RESUME PROTOCOL
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="absolute bottom-4 left-6 flex gap-6 text-[10px] font-mono text-[#444] uppercase tracking-widest">
              <span>X: {snake[0]?.x.toFixed(2) || '0.00'}</span>
              <span>Y: {snake[0]?.y.toFixed(2) || '0.00'}</span>
              <span>DIR: {direction}</span>
            </div>
          </div>

          {/* Sidebar */}
          <aside className="w-72 flex flex-col gap-6">
            <div className="bg-[#0d0d0d] border border-[#222] p-6 rounded-xl">
              <h3 className="text-[11px] text-[#666] uppercase tracking-[0.2em] mb-4">Manual Override</h3>
              <div className="flex flex-col items-center gap-2">
                <ControlButton active={direction === 'UP'} onClick={() => handleManualDirection('UP')}>W</ControlButton>
                <div className="flex gap-2">
                  <ControlButton active={direction === 'LEFT'} onClick={() => handleManualDirection('LEFT')}>A</ControlButton>
                  <ControlButton active={direction === 'DOWN'} onClick={() => handleManualDirection('DOWN')}>S</ControlButton>
                  <ControlButton active={direction === 'RIGHT'} onClick={() => handleManualDirection('RIGHT')}>D</ControlButton>
                </div>
              </div>
              <p className="mt-4 text-[10px] text-[#555] leading-relaxed font-mono uppercase text-center">
                Use WASD/Arrows to navigate. Avoid perimeter breach.
              </p>
            </div>

            <div className="bg-[#0d0d0d] border border-[#222] p-6 rounded-xl flex-1">
              <h3 className="text-[11px] text-[#666] uppercase tracking-[0.2em] mb-4">Metrics</h3>
              <div className="space-y-4">
                <MetricBar 
                  label="Expansion Rate" 
                  value={`${((snake.length / (GRID_SIZE * GRID_SIZE)) * 100).toFixed(1)}%`} 
                  percent={(snake.length / (GRID_SIZE * GRID_SIZE)) * 1000} 
                  color="bg-[#22c55e]"
                />
                <MetricBar 
                  label="Pulse Frequency" 
                  value={`${speed}ms`} 
                  percent={100 - getSpeedPercentage()} 
                  color="bg-[#fbbf24]"
                />
                <MetricBar 
                  label="Buffer Health" 
                  value={gameState === 'GAMEOVER' ? '0%' : '100%'} 
                  percent={gameState === 'GAMEOVER' ? 0 : 100} 
                  color="bg-[#22c55e]"
                />
              </div>
              
              <div className="mt-8 border-t border-[#222] pt-6">
                <h4 className="text-[9px] text-[#444] uppercase tracking-widest mb-3">Recent Logs</h4>
                <ul className="text-[10px] space-y-2 font-mono text-[#888]">
                  <li className="flex justify-between border-b border-[#1a1a1a] pb-1">
                    <span>{'>'} SYSTEM_READY</span><span className="text-[#22c55e]">OK</span>
                  </li>
                  <li className="flex justify-between border-b border-[#1a1a1a] pb-1">
                    <span>{'>'} GRID_MAPPED</span><span className="text-[#22c55e]">OK</span>
                  </li>
                  <li className="flex justify-between border-b border-[#1a1a1a] pb-1">
                    <span>{'>'} ACCEL_ENGAGED</span><span className={speed < 100 ? "text-yellow-500" : "text-[#444]"}>{speed < 100 ? "WARM" : "IDLE"}</span>
                  </li>
                </ul>
              </div>
            </div>

            <button 
              onClick={() => {
                if (gameState === 'PLAYING') setGameState('PAUSED');
                else if (gameState === 'PAUSED') setGameState('PLAYING');
              }}
              disabled={gameState === 'MENU' || gameState === 'GAMEOVER'}
              className={`w-full py-4 text-[#050505] font-bold uppercase tracking-widest text-sm rounded-lg transition-all border-b-4 duration-200 ${
                gameState === 'PAUSED' 
                  ? 'bg-[#fbbf24] hover:bg-[#fcd34d] border-[#92400e]' 
                  : 'bg-[#22c55e] hover:bg-[#4ade80] border-[#166534] shadow-[0_0_20px_rgba(34,197,94,0.2)] disabled:opacity-50 disabled:grayscale'
              }`}
            >
              {gameState === 'PAUSED' ? 'Resume Simulation' : 'Pause Simulation'}
            </button>
          </aside>
        </div>

        {/* Footer */}
        <footer className="flex justify-between items-center text-[10px] text-[#444] font-mono border-t border-[#1a1a1a] pt-4 uppercase">
          <div className="flex gap-4">
            <span>ENV: PRODUCTION</span>
            <span>OS: SNAKE_PROTOCOL_V.4.2</span>
          </div>
          <div className="flex gap-6">
            <span className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${gameState === 'PLAYING' ? 'bg-[#22c55e] animate-pulse' : 'bg-red-500'}`} />
              CORE STATUS: {gameState === 'PLAYING' ? 'NOMINAL' : 'WAITING'}
            </span>
            <span>VRAM: 2.1GB</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

function ControlButton({ children, active, onClick }: { children: ReactNode, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-12 h-12 border border-[#333] rounded flex items-center justify-center text-xl font-bold transition-all ${
        active 
          ? 'bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e] shadow-[0_0_10px_rgba(34,197,94,0.2)]' 
          : 'bg-[#111] text-[#444] hover:border-[#555] active:scale-95'
      }`}
    >
      {children}
    </button>
  );
}

function MetricBar({ label, value, percent, color }: { label: string, value: string, percent: number, color: string }) {
  return (
    <div>
      <div className="flex justify-between text-[11px] mb-1 italic text-[#999]">
        <span>{label}</span>
        <span className="font-mono">{value}</span>
      </div>
      <div className="h-1 bg-[#111] w-full rounded-full overflow-hidden border border-[#222]">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
          className={`h-full ${color}`} 
        />
      </div>
    </div>
  );
}



