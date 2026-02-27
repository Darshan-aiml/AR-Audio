import { usePlayerStore } from '../store';

export function LyricsDisplay() {
  const { playlist } = usePlayerStore();
  const currentSong = playlist[0];

  if (!currentSong) return null;

  // Note: This component is deprecated. Use FloatingLyrics instead for the new floating lyrics display.
  return null;
}
