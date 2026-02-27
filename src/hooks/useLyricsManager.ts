import { useRef } from 'react';
import { usePlayerStore } from '../store';
import { lyricsService } from '../services/lyricsService';

interface CachedLyrics {
  [key: string]: {
    lyrics: string;
    timestamp: number;
  };
}

// In-memory cache for lyrics (persists during session)
const lyricsCache: CachedLyrics = {};
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

export function useLyricsManager() {
  const { 
    fetchLyricsForCurrentSong, 
    lyrics, 
    isLoadingLyrics,
    playlist,
    currentIndex
  } = usePlayerStore();

  const isFetchingRef = useRef(false);

  // Generate cache key from artist and title
  const getCacheKey = (artist: string, title: string): string => {
    return `${artist}||${title}`.toLowerCase();
  };

  // Check if lyrics are in cache
  const getLyricsFromCache = (artist: string, title: string): string | null => {
    const key = getCacheKey(artist, title);
    const cached = lyricsCache[key];

    if (cached) {
      const now = Date.now();
      if (now - cached.timestamp < CACHE_DURATION) {
        console.log('Lyrics loaded from cache:', key);
        return cached.lyrics;
      } else {
        // Cache expired
        delete lyricsCache[key];
      }
    }
    return null;
  };

  // Save lyrics to cache
  const saveLyricsToCache = (artist: string, title: string, lyrics: string) => {
    const key = getCacheKey(artist, title);
    lyricsCache[key] = {
      lyrics,
      timestamp: Date.now(),
    };
  };

  // Get cache stats
  const getCacheStats = () => {
    return {
      itemsInCache: Object.keys(lyricsCache).length,
      cacheSize: JSON.stringify(lyricsCache).length,
    };
  };

  // Force refresh lyrics
  const refreshLyrics = async () => {
    if (isFetchingRef.current) return;

    isFetchingRef.current = true;
    try {
      await fetchLyricsForCurrentSong();
    } finally {
      isFetchingRef.current = false;
    }
  };

  // Clear cache
  const clearCache = () => {
    Object.keys(lyricsCache).forEach(key => delete lyricsCache[key]);
    console.log('Lyrics cache cleared');
  };

  // Prefetch lyrics for next song
  const prefetchNextSongLyrics = () => {
    const nextIndex = currentIndex + 1;
    if (nextIndex < playlist.length) {
      const nextSong = playlist[nextIndex];
      if (nextSong) {
        const cachedLyrics = getLyricsFromCache(
          nextSong.artist || 'Unknown',
          nextSong.name
        );
        if (!cachedLyrics) {
          // Optionally prefetch in background
          lyricsService.getLyrics(
            nextSong.artist || 'Unknown',
            nextSong.name
          ).then(result => {
            if (result) {
              saveLyricsToCache(
                nextSong.artist || 'Unknown',
                nextSong.name,
                result.lyrics
              );
            }
          }).catch(error => {
            console.error('Error prefetching lyrics:', error);
          });
        }
      }
    }
  };

  return {
    lyrics,
    isLoadingLyrics,
    refreshLyrics,
    clearCache,
    getCacheStats,
    prefetchNextSongLyrics,
    getLyricsFromCache,
    saveLyricsToCache,
  };
}
