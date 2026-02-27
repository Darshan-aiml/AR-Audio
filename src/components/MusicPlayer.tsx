import { useRef, useState, useEffect } from 'react';
import { usePlayerStore } from '../store';
import { useGestureStore } from '../gestureStore';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Music, Upload, Mic } from 'lucide-react';
import { motion } from 'framer-motion';


const formatTime = (time: number) => {
    if (!time) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
};

export function MusicPlayer() {
  const { 
      playlist, currentIndex, isPlaying, play, pause, next, prev,  addSongs, 
      volume, progress, duration, setProgress, setDuration, setVolume,
      autoTranscribe, startAutoTranscription, clearTranscription, isTranscribing,
      setAutoTranscribe
  } = usePlayerStore();
  const currentSong = playlist[currentIndex];
  
  const windowRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const volumeSliderRef = useRef<HTMLDivElement>(null);
  
  // Window Position State
  const [position, setPosition] = useState({ x: 100, y: 100 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isAdjustingVolumeSlider, setIsAdjustingVolumeSlider] = useState(false);

  // Use raw gesture store for performance in the drag loop
  const gestureX = useGestureStore((state) => state.x);
  const gestureY = useGestureStore((state) => state.y);
  const isPinching = useGestureStore((state) => state.isPinching);

  // Drag Logic & Volume Slider Selection
  useEffect(() => {
    if (!headerRef.current || !volumeSliderRef.current) return;

    const screenX = gestureX * window.innerWidth;
    const screenY = gestureY * window.innerHeight;

    // Check if pinching on volume slider
    if (isPinching && !isAdjustingVolumeSlider) {
      const sliderRect = volumeSliderRef.current.getBoundingClientRect();
      const isOnSlider = (
        screenX >= sliderRect.left &&
        screenX <= sliderRect.right &&
        screenY >= sliderRect.top &&
        screenY <= sliderRect.bottom
      );

      if (isOnSlider) {
        // Pinching on slider - set volume based on X position
        setIsAdjustingVolumeSlider(true);
      } else {
        // Check if pinch started on header for dragging
        const rect = headerRef.current.getBoundingClientRect();
        if (
          screenX >= rect.left &&
          screenX <= rect.right &&
          screenY >= rect.top &&
          screenY <= rect.bottom &&
          !isDragging
        ) {
          setIsDragging(true);
          setDragOffset({
            x: screenX - position.x,
            y: screenY - position.y
          });
        }
      }
    }

    // Dragging window
    if (isDragging && isPinching) {
      const nextX = screenX - dragOffset.x;
      const nextY = screenY - dragOffset.y;
      
      if (Math.abs(nextX - position.x) > 1 || Math.abs(nextY - position.y) > 1) {
        setPosition({ x: nextX, y: nextY });
      }
    }

    // Stop interactions when pinch released
    if (!isPinching && (isDragging || isAdjustingVolumeSlider)) {
      setIsDragging(false);
      setIsAdjustingVolumeSlider(false);
    }
  }, [gestureX, gestureY, isPinching, isDragging, isAdjustingVolumeSlider, position, dragOffset]);

  // Handle File Input
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addSongs(e.target.files);
    }
  };

  // Volume control - only when pinching on slider
  useEffect(() => {
    if (isAdjustingVolumeSlider && volumeSliderRef.current) {
      const screenX = gestureX * window.innerWidth;
      const sliderRect = volumeSliderRef.current.getBoundingClientRect();
      
      // Calculate volume based on X position within slider
      const sliderWidth = sliderRect.right - sliderRect.left;
      const positionInSlider = screenX - sliderRect.left;
      const newVolume = Math.max(0, Math.min(1, positionInSlider / sliderWidth));
      
      setVolume(newVolume);
    }
  }, [gestureX, isAdjustingVolumeSlider]);


  const audioRef = useRef<HTMLAudioElement>(null);

  // Sync audio state
  useEffect(() => {
    if (audioRef.current) {
        audioRef.current.volume = volume;
        if (isPlaying) {
            audioRef.current.play().catch(e => console.error("Playback failed", e));
        } else {
            audioRef.current.pause();
        }
    }
  }, [isPlaying, volume, currentSong]); // If song changes, audio element will reload via src prop?
  // Actually, we rely on src prop change triggering reload.

  // Auto-transcribe lyrics from uploaded song
  useEffect(() => {
    if (isPlaying && autoTranscribe && audioRef.current && currentSong) {
      // Clear previous transcription when song changes
      clearTranscription();
      // Start transcription for current song
      startAutoTranscription(audioRef.current);
    }
  }, [currentIndex, isPlaying, autoTranscribe, currentSong]);

  return (
    <motion.div
      ref={windowRef}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1, x: position.x, y: position.y }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="absolute w-80 glass rounded-3xl overflow-hidden text-white z-50 pointer-events-auto shadow-2xl"
      style={{ left: 0, top: 0 }} // Position controlled via transform
    >
      {/* Header / Drag Handle */}
      <div 
        ref={headerRef}
        className={`h-12 bg-white/5 flex items-center px-4 cursor-grab active:cursor-grabbing ${isDragging ? 'bg-white/10' : ''}`}
      >
        <div className="flex space-x-2">
           <div className="w-3 h-3 rounded-full bg-red-400"></div>
           <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
           <div className="w-3 h-3 rounded-full bg-green-400"></div>
        </div>
        <span className="ml-4 text-sm font-medium opacity-80 select-none">Now Playing</span>
      </div>

      {/* Content */}
      <div className="p-6 flex flex-col items-center">
        <div className="w-48 h-48 bg-black/20 rounded-2xl mb-6 flex items-center justify-center shadow-inner overflow-hidden relative">
           {currentSong?.cover ? (
               <img 
                 src={currentSong.cover} 
                 alt="Album Art" 
                 className="w-full h-full object-cover" 
                 draggable={false} 
                 onError={(e) => {
                     e.currentTarget.style.display = 'none';
                     // Note: We are not dynamically creating a fallback icon here as it's complex in React.
                     // A better approach is state-based, but for simplicity, we just hide the broken image.
                     // The background remains.
                 }}
               />
           ) : (
                <Music size={64} className="opacity-50" />
           )}
           {currentSong?.cover && <div className="absolute inset-0 bg-black/10 pointer-events-none" />} 
        </div>
        
        <h2 className="text-xl font-bold truncate w-full text-center mb-1">
          {currentSong?.name || "No Song Selected"}
        </h2>
        <p className="text-sm opacity-60 mb-6">{currentSong?.artist || "Local Playlist"}</p>

        {/* Progress Bar */}
        <div className="w-full mb-6">
            <input 
              type="range" 
              min={0} 
              max={currentSong ? 100 : 0} 
              value={duration ? (progress / duration) * 100 : 0}
              onChange={(e) => {
                  const val = Number(e.target.value);
                  const newTime = (val / 100) * duration;
                  const audio = document.querySelector('audio');
                  if(audio) audio.currentTime = newTime;
                  setProgress(val); // optimistic update
              }}
              className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer range-thumb-white"
            />
            <div className="flex justify-between text-xs opacity-50 mt-1">
                <span>{formatTime(progress)}</span>
                <span>{formatTime(duration)}</span>
            </div>
        </div>

        {/* Controls */}
        <div className="flex items-center space-x-6 mb-8">
           <ARButton icon={<SkipBack size={24} />} onClick={prev} />
           <ARButton 
             icon={isPlaying ? <Pause size={32} fill="white" /> : <Play size={32} fill="white" className="ml-1" />} 
             onClick={isPlaying ? pause : play} 
             variant="primary"
           />
           <ARButton icon={<SkipForward size={24} />} onClick={next} />
        </div>

        {/* Volume & Additional Controls */}
        <motion.div 
          className={`w-full transition-all ${isAdjustingVolumeSlider ? 'bg-white/10 rounded-lg p-4 -mx-2' : 'p-2'}`}
          animate={{ 
            paddingLeft: isAdjustingVolumeSlider ? 16 : 8,
            paddingRight: isAdjustingVolumeSlider ? 16 : 8
          }}
        >
          {/* Volume Control Section - Apple Music Style */}
          <motion.div 
            className="w-full flex items-center justify-between gap-3"
            animate={{ gap: isAdjustingVolumeSlider ? 12 : 12 }}
          >
            {/* Volume Icon */}
            <motion.div
              animate={{ 
                scale: isAdjustingVolumeSlider ? 1.15 : 1,
              }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            >
              {volume > 0.5 ? (
                <Volume2 size={20} className="text-white" />
              ) : volume > 0 ? (
                <Volume2 size={20} className="text-white/80" />
              ) : (
                <VolumeX size={20} className="text-white/60" />
              )}
            </motion.div>

            {/* Volume Slider - Apple Music Style */}
            <div 
              ref={volumeSliderRef}
              className={`flex-1 h-6 flex items-center cursor-pointer transition-all ${
                isAdjustingVolumeSlider ? 'px-2' : ''
              }`}
            >
              {/* Slider track */}
              <div className="w-full h-1 rounded-full bg-white/30 relative overflow-visible">
                {/* Active fill */}
                <motion.div
                  className="h-full rounded-full bg-white"
                  animate={{ 
                    width: `${volume * 100}%`,
                    boxShadow: isAdjustingVolumeSlider
                      ? '0 0 8px rgba(255, 255, 255, 0.6)'
                      : 'none'
                  }}
                  transition={{
                    width: { type: 'spring', stiffness: 600, damping: 40 },
                    boxShadow: { duration: 0.2 }
                  }}
                />

                {/* Draggable handle */}
                <motion.div
                  className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white border border-white/30 shadow-lg transition-all ${
                    isAdjustingVolumeSlider ? 'scale-100 shadow-xl' : 'scale-0'
                  }`}
                  style={{ left: `${volume * 100}%`, marginLeft: '-8px' }}
                  animate={{
                    scale: isAdjustingVolumeSlider ? 1 : 0,
                    boxShadow: isAdjustingVolumeSlider
                      ? '0 2px 12px rgba(255, 255, 255, 0.4)'
                      : '0 0 0px rgba(255, 255, 255, 0)'
                  }}
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              </div>
            </div>

            {/* Volume Percentage */}
            <motion.span 
              className={`font-semibold min-w-[2rem] text-right text-sm transition-all ${
                isAdjustingVolumeSlider 
                  ? 'text-white' 
                  : 'text-white/60'
              }`}
              animate={{ 
                scale: isAdjustingVolumeSlider ? 1.05 : 1
              }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            >
              {Math.round(volume * 100)}%
            </motion.span>
            
            
            {/* Auto-Transcribe Button */}
            <button
              onClick={() => setAutoTranscribe(!autoTranscribe)}
              className={`transition-colors ${autoTranscribe && isTranscribing ? 'text-green-400 animate-pulse' : autoTranscribe ? 'text-green-400 hover:bg-green-500/20' : 'hover:bg-white/10'} p-2 rounded-full`}
              title={autoTranscribe ? "Auto-transcription: ON" : "Auto-transcription: OFF"}
            >
              <Mic size={20} />
            </button>
            
            {/* Upload Button */}
            <label className="cursor-pointer hover:bg-white/10 p-2 rounded-full transition">
                <Upload size={20} />
                <input 
                  type="file" 
                  multiple 
                  accept="audio/*" 
                  className="hidden" 
                  onChange={handleFileChange}
                />
            </label>
          </motion.div>
        </motion.div>
      </div>
      
      {/* Hidden Audio Element */}
      <audio 
        ref={audioRef}
        src={currentSong?.url}
        onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (el.duration) {
                // Throttle updates slightly? or direct.
                setProgress(el.currentTime);
                setDuration(el.duration);
            }
        }}
        onEnded={next}
        onPlay={() => play()}
        onPause={() => pause()}
      />
    </motion.div>
  );
}

// AR Button Component (with hover/pinch detection)
function ARButton({ icon, onClick, variant = 'secondary' }: { icon: React.ReactNode, onClick: () => void, variant?: 'primary' | 'secondary' }) {
    const ref = useRef<HTMLButtonElement>(null);
    const { isHovered, isPinched } = useArInteraction(ref);
    const lastTriggerRef = useRef(0);
    const prevPinchRef = useRef(false);
    
    // Trigger click on pinch start with debounce
    useEffect(() => {
        const now = Date.now();
        if (isHovered && isPinched && !prevPinchRef.current && (now - lastTriggerRef.current > 500)) {
            onClick();
            lastTriggerRef.current = now;
        }
        prevPinchRef.current = isPinched;
    }, [isHovered, isPinched, onClick]);

    return (
        <button
            ref={ref}
            onClick={onClick}
            className={`
                flex items-center justify-center rounded-full transition-all duration-300
                ${variant === 'primary' ? 'w-16 h-16 bg-white/20 hover:bg-white/30 backdrop-blur-lg' : 'w-12 h-12 hover:bg-white/10'}
                ${isHovered ? 'scale-110 ring-2 ring-white/50' : ''}
                ${isPinched ? 'scale-95 bg-white/40' : ''}
            `}
        >
            {icon}
        </button>
    );
}

// Helper hook for AR Interaction
import { useArInteraction } from '../hooks/useArInteraction';
