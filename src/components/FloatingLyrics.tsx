import { useEffect, useState } from 'react';
import { usePlayerStore } from '../store';
import { motion, AnimatePresence } from 'framer-motion';

export function FloatingLyrics() {
  const { 
    lyrics, isLoadingLyrics, fetchLyricsForCurrentSong, 
    playlist, currentIndex, transcribedLyrics
  } = usePlayerStore();
  const [displayedLines, setDisplayedLines] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'lyrics' | 'transcribed'>('lyrics');
  const [displayedTranscribedLines, setDisplayedTranscribedLines] = useState<string[]>([]);

  const currentSong = playlist[currentIndex];

  useEffect(() => {
    if (currentSong && !lyrics) {
      fetchLyricsForCurrentSong();
    }
  }, [currentIndex, currentSong]);

  useEffect(() => {
    if (lyrics) {
      const lines = lyrics.lyrics.split('\n').filter(line => line.trim().length > 0);
      setDisplayedLines(lines);
    }
  }, [lyrics]);

  useEffect(() => {
    if (transcribedLyrics) {
      const lines = transcribedLyrics.split('\n').filter(line => line.trim().length > 0);
      setDisplayedTranscribedLines(lines);
    }
  }, [transcribedLyrics]);

  if (!currentSong) return null;

  const linesToDisplay = activeTab === 'lyrics' ? displayedLines : displayedTranscribedLines;

  return (
    <div className="fixed right-0 top-0 h-screen w-96 pointer-events-none z-30 overflow-hidden">
      {/* Tab Switcher */}
      <div className="absolute top-4 right-4 flex gap-2 pointer-events-auto z-40">
        <button
          onClick={() => setActiveTab('lyrics')}
          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'lyrics'
              ? 'bg-white text-black'
              : 'bg-white/20 text-white hover:bg-white/30'
          }`}
        >
          Lyrics
        </button>
        {transcribedLyrics && (
          <button
            onClick={() => setActiveTab('transcribed')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'transcribed'
                ? 'bg-white text-black'
                : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            Transcribed
          </button>
        )}
      </div>

      {/* Floating Lyrics Container */}
      <div className="absolute inset-0 flex flex-col p-6 pt-16 overflow-y-auto">
        <AnimatePresence mode="wait">
          {isLoadingLyrics && activeTab === 'lyrics' ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center h-32"
            >
              <div className="text-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full mx-auto mb-2"
                />
                <p className="text-white/50 text-sm">Loading...</p>
              </div>
            </motion.div>
          ) : linesToDisplay.length > 0 ? (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {linesToDisplay.map((line, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20, x: 40 }}
                  animate={{ 
                    opacity: 1, 
                    y: 0, 
                    x: 0,
                  }}
                  transition={{ 
                    delay: index * 0.05,
                    duration: 0.5,
                    type: 'spring',
                    stiffness: 100
                  }}
                  className="group"
                >
                  <p className="text-white font-bold text-2xl leading-relaxed drop-shadow-lg group-hover:text-yellow-300 transition-colors">
                    {line}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center h-32"
            >
              <p className="text-white/50 text-sm text-center">No lyrics available</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Gradient Overlay for Better Readability */}
      <div className="absolute inset-0 bg-gradient-to-l from-black/80 via-black/40 to-transparent pointer-events-none" />
    </div>
  );
}
