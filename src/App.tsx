/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Trophy, Music, Gamepad2, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Constants ---
const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 }; // Up
const GAME_SPEED = 150;

const TRACKS = [
  {
    id: 1,
    title: "Cyberpunk Pulse",
    artist: "AI Synth-01",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    color: "from-cyan-500 to-blue-600"
  },
  {
    id: 2,
    title: "Neon Horizon",
    artist: "AI Synth-02",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    color: "from-magenta-500 to-purple-600"
  },
  {
    id: 3,
    title: "Digital Drift",
    artist: "AI Synth-03",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    color: "from-lime-500 to-green-600"
  }
];

export default function App() {
  // --- Snake Game State ---
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTrack = TRACKS[currentTrackIndex];

  // --- Game Logic ---
  const generateFood = useCallback(() => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Ensure food doesn't spawn on snake
      const onSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    setFood(newFood);
  }, [snake]);

  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = {
        x: (head.x + direction.x + GRID_SIZE) % GRID_SIZE,
        y: (head.y + direction.y + GRID_SIZE) % GRID_SIZE,
      };

      // Check collision with self
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setIsGameOver(true);
        setIsPaused(true);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check if ate food
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        generateFood();
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, isGameOver, isPaused, generateFood]);

  useEffect(() => {
    if (!isPaused && !isGameOver) {
      gameLoopRef.current = setInterval(moveSnake, GAME_SPEED);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [moveSnake, isPaused, isGameOver]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          if (direction.y === 0) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
          if (direction.y === 0) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
          if (direction.x === 0) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
          if (direction.x === 0) setDirection({ x: 1, y: 0 });
          break;
        case ' ':
          setIsPaused(prev => !prev);
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setIsGameOver(false);
    setIsPaused(false);
    generateFood();
  };

  useEffect(() => {
    if (score > highScore) setHighScore(score);
  }, [score, highScore]);

  // --- Music Logic ---
  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skipTrack = (dir: 'next' | 'prev') => {
    let nextIndex;
    if (dir === 'next') {
      nextIndex = (currentTrackIndex + 1) % TRACKS.length;
    } else {
      nextIndex = (currentTrackIndex - 1 + TRACKS.length) % TRACKS.length;
    }
    setCurrentTrackIndex(nextIndex);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.src = currentTrack.url;
      if (isPlaying) {
        audioRef.current.play().catch(e => console.log("Audio play failed", e));
      }
    }
  }, [currentTrackIndex]);

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white font-sans selection:bg-cyan-500/30 flex flex-col items-center justify-center p-4 overflow-hidden relative">
      {/* Scanline Overlay */}
      <div className="fixed inset-0 pointer-events-none z-50 opacity-[0.03] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />
      
      {/* Background Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-cyan-500/10 blur-[120px] rounded-full" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-magenta-500/10 blur-[120px] rounded-full" />
      </div>

      <audio ref={audioRef} onEnded={() => skipTrack('next')} />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Sidebar: Stats & Info */}
        <div className="lg:col-span-3 space-y-6 order-2 lg:order-1">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md"
          >
            <div className="flex items-center gap-3 mb-6">
              <Gamepad2 className="text-cyan-400 w-6 h-6" />
              <h2 className="text-xl font-bold tracking-tight">Game Stats</h2>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <span className="text-white/50 text-[10px] uppercase tracking-[0.3em] font-pixel">Score</span>
                <span 
                  className="text-5xl font-digital text-cyan-400 glitch-text leading-none" 
                  data-text={score}
                >
                  {score}
                </span>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-white/50 text-[10px] uppercase tracking-[0.3em] font-pixel">High Score</span>
                <span 
                  className="text-4xl font-digital text-magenta-400 glitch-text leading-none" 
                  data-text={highScore}
                >
                  {highScore}
                </span>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md relative overflow-hidden"
          >
            <div className="scanline" />
            <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-[0.3em] mb-4 font-pixel">System Log</h3>
            <div className="font-mono text-[10px] space-y-1 text-cyan-500/70">
              <p className="flex gap-2"><span className="text-white/20">[{new Date().toLocaleTimeString([], {hour12: false})}]</span> KERNEL_INIT_SUCCESS</p>
              <p className="flex gap-2"><span className="text-white/20">[{new Date().toLocaleTimeString([], {hour12: false})}]</span> SNAKE_CORE_ACTIVE</p>
              <p className="flex gap-2"><span className="text-white/20">[{new Date().toLocaleTimeString([], {hour12: false})}]</span> AUDIO_SYNC_ESTABLISHED</p>
              <p className="flex gap-2 animate-pulse"><span className="text-white/20">[{new Date().toLocaleTimeString([], {hour12: false})}]</span> LISTENING_FOR_INPUT...</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md"
          >
            <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-[0.3em] mb-4 font-pixel">Controls</h3>
            <ul className="space-y-2 text-sm text-white/70">
              <li className="flex justify-between"><span>Move</span> <span className="text-cyan-400">Arrows</span></li>
              <li className="flex justify-between"><span>Pause</span> <span className="text-cyan-400">Space</span></li>
            </ul>
          </motion.div>
        </div>

        {/* Center: Snake Game */}
        <div className="lg:col-span-6 flex flex-col items-center order-1 lg:order-2">
          <div className="relative group">
            {/* Game Border Glow */}
            <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-magenta-500 rounded-xl blur opacity-20 group-hover:opacity-40 transition duration-1000" />
            
            <div 
              className="relative bg-black/80 border border-white/10 rounded-xl overflow-hidden shadow-2xl"
              style={{ 
                width: 'min(90vw, 400px)', 
                height: 'min(90vw, 400px)',
                display: 'grid',
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`
              }}
            >
              {/* Render Snake */}
              {snake.map((segment, i) => (
                <motion.div
                  key={`${i}-${segment.x}-${segment.y}`}
                  initial={false}
                  animate={{ scale: 1 }}
                  className={`rounded-sm ${i === 0 ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)] z-10' : 'bg-cyan-600/60'}`}
                  style={{
                    gridColumnStart: segment.x + 1,
                    gridRowStart: segment.y + 1,
                  }}
                />
              ))}

              {/* Render Food */}
              <motion.div
                animate={{ 
                  scale: [1, 1.2, 1],
                  opacity: [0.8, 1, 0.8]
                }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="bg-magenta-500 rounded-full shadow-[0_0_15px_rgba(217,70,239,0.8)]"
                style={{
                  gridColumnStart: food.x + 1,
                  gridRowStart: food.y + 1,
                }}
              />

              {/* Overlays */}
              <AnimatePresence>
                {(isPaused || isGameOver) && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center"
                  >
                    {isGameOver ? (
                      <>
                        <Trophy className="w-16 h-16 text-magenta-500 mb-4" />
                        <h2 className="text-3xl font-black uppercase italic tracking-tighter mb-2">Game Over</h2>
                        <p className="text-white/60 mb-6">Final Score: {score}</p>
                        <button 
                          onClick={resetGame}
                          className="px-8 py-3 bg-white text-black font-bold rounded-full hover:bg-cyan-400 transition-colors flex items-center gap-2"
                        >
                          <RefreshCw className="w-4 h-4" /> Try Again
                        </button>
                      </>
                    ) : (
                      <>
                        <Gamepad2 className="w-16 h-16 text-cyan-500 mb-4" />
                        <h2 className="text-3xl font-black uppercase italic tracking-tighter mb-2">Paused</h2>
                        <p className="text-white/60 mb-6">Press Space to Resume</p>
                        <button 
                          onClick={() => setIsPaused(false)}
                          className="px-8 py-3 bg-cyan-500 text-white font-bold rounded-full hover:bg-cyan-400 transition-colors"
                        >
                          Resume
                        </button>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-4 text-white/30">
            <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
            <span className="text-xs uppercase tracking-widest font-bold">System Online</span>
          </div>
        </div>

        {/* Right Sidebar: Music Player */}
        <div className="lg:col-span-3 space-y-6 order-3">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-md overflow-hidden relative"
          >
            {/* Track Background Glow */}
            <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${currentTrack.color} opacity-10 blur-3xl`} />
            
            <div className="flex items-center gap-3 mb-6 relative">
              <Music className="text-magenta-400 w-6 h-6" />
              <h2 className="text-xl font-bold tracking-tight">Audio Core</h2>
            </div>

            <div className="relative mb-8">
              <div className="aspect-square rounded-xl bg-black/40 border border-white/5 flex items-center justify-center group overflow-hidden">
                <motion.div 
                  animate={{ 
                    rotate: isPlaying ? 360 : 0,
                    scale: isPlaying ? [1, 1.05, 1] : 1
                  }}
                  transition={{ 
                    rotate: { repeat: Infinity, duration: 10, ease: "linear" },
                    scale: { repeat: Infinity, duration: 2 }
                  }}
                  className={`w-32 h-32 rounded-full bg-gradient-to-br ${currentTrack.color} flex items-center justify-center shadow-[0_0_30px_rgba(0,0,0,0.5)]`}
                >
                  <div className="w-8 h-8 rounded-full bg-black/80 border-2 border-white/10" />
                </motion.div>
              </div>
            </div>

            <div className="text-center mb-8">
              <h3 className="font-bold text-lg truncate">{currentTrack.title}</h3>
              <p className="text-white/40 text-sm">{currentTrack.artist}</p>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button 
                onClick={() => skipTrack('prev')}
                className="p-3 text-white/60 hover:text-white hover:bg-white/10 rounded-full transition-all"
              >
                <SkipBack className="w-5 h-5" />
              </button>
              <button 
                onClick={togglePlay}
                className="w-14 h-14 bg-white text-black flex items-center justify-center rounded-full hover:scale-105 active:scale-95 transition-all shadow-lg"
              >
                {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
              </button>
              <button 
                onClick={() => skipTrack('next')}
                className="p-3 text-white/60 hover:text-white hover:bg-white/10 rounded-full transition-all"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-8 flex items-center gap-3">
              <Volume2 className="w-4 h-4 text-white/30" />
              <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
                <motion.div 
                  animate={{ width: isPlaying ? '100%' : '0%' }}
                  transition={{ duration: 120, ease: "linear" }}
                  className={`h-full bg-gradient-to-r ${currentTrack.color}`}
                />
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white/5 border border-white/10 p-4 rounded-2xl backdrop-blur-md"
          >
            <h3 className="text-xs font-bold text-white/40 uppercase tracking-[0.2em] mb-4 px-2">Playlist</h3>
            <div className="space-y-1">
              {TRACKS.map((track, i) => (
                <button
                  key={track.id}
                  onClick={() => {
                    setCurrentTrackIndex(i);
                    setIsPlaying(true);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between group ${i === currentTrackIndex ? 'bg-white/10 text-white' : 'text-white/40 hover:bg-white/5 hover:text-white/60'}`}
                >
                  <span className="truncate">{track.title}</span>
                  {i === currentTrackIndex && isPlaying && (
                    <div className="flex gap-0.5 items-end h-3">
                      <motion.div animate={{ height: [4, 12, 6] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-0.5 bg-cyan-400" />
                      <motion.div animate={{ height: [8, 4, 10] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-0.5 bg-cyan-400" />
                      <motion.div animate={{ height: [6, 10, 4] }} transition={{ repeat: Infinity, duration: 0.4 }} className="w-0.5 bg-cyan-400" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        </div>

      </div>

      {/* Footer Branding */}
      <div className="mt-12 text-white/10 flex items-center gap-6">
        <span className="text-[10vw] font-black uppercase italic tracking-tighter select-none">Rhythm</span>
        <span className="text-[10vw] font-black uppercase italic tracking-tighter select-none text-transparent border-t border-b border-white/5">Snake</span>
      </div>
    </div>
  );
}
