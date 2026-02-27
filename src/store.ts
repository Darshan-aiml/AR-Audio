import { create } from 'zustand';
import * as musicMetadata from 'music-metadata-browser';
import { lyricsService, Lyrics } from './services/lyricsService';
import { transcriptionService, TranscriptionResult } from './services/transcriptionService';

export interface Song {
  name: string;
  artist?: string;
  url: string;
  type: string;
  cover?: string;
}

interface PlayerState {
  playlist: Song[];
  currentIndex: number;
  isPlaying: boolean;
  volume: number;
  progress: number;
  duration: number;
  
  // Lyrics State
  lyrics: Lyrics | null;
  isLoadingLyrics: boolean;
  
  // Transcription State - Auto-generated lyrics
  transcribedLyrics: string;
  isTranscribing: boolean;
  autoTranscribe: boolean;
  transcriptionMethod: 'web-speech' | 'api' | 'none';
  
  // Actions
  addSongs: (files: FileList) => Promise<void>;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  setVolume: (val: number) => void;
  setProgress: (val: number) => void;
  setDuration: (val: number) => void;
  setCurrentIndex: (index: number) => void;
  
  // Lyrics Actions
  fetchLyricsForCurrentSong: () => Promise<void>;
  clearLyrics: () => void;
  
  // Transcription Actions
  startAutoTranscription: (audioElement: HTMLAudioElement) => void;
  stopAutoTranscription: () => void;
  setAutoTranscribe: (enabled: boolean) => void;
  setTranscribedLyrics: (lyrics: string) => void;
  clearTranscription: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  playlist: [],
  currentIndex: 0,
  isPlaying: false,
  volume: 0.5,
  progress: 0,
  duration: 0,
  
  // Lyrics
  lyrics: null,
  isLoadingLyrics: false,
  
  // Transcription - Auto-generated lyrics from uploaded songs
  transcribedLyrics: '',
  isTranscribing: false,
  autoTranscribe: true, // Enabled by default
  transcriptionMethod: 'web-speech',

  addSongs: async (files) => {
    const newSongs: Song[] = await Promise.all(
      Array.from(files).map(async (file) => {
        let coverUrl: string | undefined = undefined;
        try {
          // Use music-metadata-browser's parseBlob
          const metadata = await musicMetadata.parseBlob(file);
          const picture = metadata.common.picture?.[0];
          const artist = metadata.common.artist;
          const title = metadata.common.title;
          
          if (picture && picture.data && picture.data.length > 0) {
            console.log(`Found picture for ${file.name}, format: ${picture.format}, size: ${picture.data.length} bytes`);
            
            // In some environments, picture.data is a node Buffer, 
            // but in the browser, Blob takes any sort of ArrayBuffer/Uint8Array.
            // Defensive Blob creation.
            const data = new Uint8Array(picture.data);
            const blob = new Blob([data], { type: picture.format || 'image/jpeg' });
            coverUrl = URL.createObjectURL(blob);
          } else {
            console.log(`No valid picture found for ${file.name}`);
          }

          return {
            name: title || file.name,
            artist: artist || "Unknown Artist",
            url: URL.createObjectURL(file),
            type: file.type,
            cover: coverUrl,
          };
        } catch (error) {
          console.error(`Failed to parse metadata for ${file.name}`, error);
          return {
            name: file.name,
            artist: "Unknown Artist",
            url: URL.createObjectURL(file),
            type: file.type,
            cover: undefined
          };
        }
      })
    );

    set((state) => ({ playlist: [...state.playlist, ...newSongs] }));
  },

  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  togglePlay: () => set(state => ({ isPlaying: !state.isPlaying })),
  
  next: () => {
    const { currentIndex, playlist } = get();
    if (currentIndex < playlist.length - 1) {
      set({ currentIndex: currentIndex + 1, isPlaying: true });
      get().fetchLyricsForCurrentSong();
    }
  },
  
  prev: () => {
    const { currentIndex } = get();
    if (currentIndex > 0) {
      set({ currentIndex: currentIndex - 1, isPlaying: true });
      get().fetchLyricsForCurrentSong();
    }
  },

  setVolume: (val) => set({ volume: Math.max(0, Math.min(1, val)) }),
  setProgress: (val) => set({ progress: val }),
  setDuration: (val) => set({ duration: val }),
  setCurrentIndex: (index) => {
    set({ currentIndex: index, isPlaying: true });
    get().fetchLyricsForCurrentSong();
  },
  
  // Lyrics Actions
  fetchLyricsForCurrentSong: async () => {
    const { playlist, currentIndex } = get();
    const currentSong = playlist[currentIndex];
    
    if (!currentSong) return;
    
    set({ isLoadingLyrics: true });
    
    try {
      // Extract artist and title
      const artist = currentSong.artist || 'Unknown';
      const title = currentSong.name || '';
      
      // Fetch lyrics
      const lyrics = await lyricsService.getLyrics(artist, title);
      
      if (lyrics && lyrics.lyrics) {
        set({ lyrics, isLoadingLyrics: false });
      } else {
        set({ lyrics: null, isLoadingLyrics: false });
      }
    } catch (error) {
      console.error('Error fetching lyrics:', error);
      set({ lyrics: null, isLoadingLyrics: false });
    }
  },
  
  clearLyrics: () => {
    set({ lyrics: null, isLoadingLyrics: false });
  },

  // Transcription Actions - Auto-generate lyrics from audio
  startAutoTranscription: (audioElement: HTMLAudioElement) => {
    const { autoTranscribe, isTranscribing } = get();
    
    if (!autoTranscribe || isTranscribing) return;
    
    set({ isTranscribing: true, transcribedLyrics: '' });
    
    try {
      // Check browser support
      const support = transcriptionService.checkBrowserSupport();
      const { currentIndex, playlist } = get();
      const currentSong = playlist[currentIndex];

      if (!support.webSpeechAPI) {
        // Fallback: Generate template
        if (currentSong) {
          const result = transcriptionService.generateBasicTranscription(
            currentSong.artist || 'Unknown',
            currentSong.name,
            audioElement.duration || 0
          );
          set({
            transcribedLyrics: result.text,
            transcriptionMethod: 'none',
            isTranscribing: false,
          });
        }
        return;
      }

      // Start Web Speech API transcription
      transcriptionService.transcribeAudioWithWebSpeech(
        audioElement,
        // onChunk callback
        (chunk) => {
          set((state) => ({
            transcribedLyrics: state.transcribedLyrics + chunk.text + ' ',
          }));
        },
        // onComplete callback
        (result: TranscriptionResult) => {
          set({
            transcribedLyrics: transcriptionService.cleanTranscription(result.text),
            isTranscribing: false,
          });
        },
        // onError callback
        (error: string) => {
          console.error('Transcription error:', error);
          set({ isTranscribing: false });
        }
      );
    } catch (error) {
      console.error('Failed to start transcription:', error);
      set({ isTranscribing: false });
    }
  },

  stopAutoTranscription: () => {
    set({ isTranscribing: false });
  },

  setAutoTranscribe: (enabled: boolean) => {
    set({ autoTranscribe: enabled });
  },

  setTranscribedLyrics: (lyrics: string) => {
    set({ transcribedLyrics: lyrics });
  },

  clearTranscription: () => {
    set({ transcribedLyrics: '', isTranscribing: false });
  },
}));
