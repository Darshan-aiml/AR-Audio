import axios from 'axios';

export interface Lyrics {
  title: string;
  artist: string;
  lyrics: string;
  url?: string;
}

// Using Genius API - you'll need to add your token in .env
// @ts-ignore
const GENIUS_API_TOKEN = import.meta.env?.VITE_GENIUS_API_TOKEN || '';
const GENIUS_API_BASE = 'https://api.genius.com';

// Fallback: Use a free lyrics API
const LYRICS_API_BASE = 'https://api.lyrics.ovh/v1';

export const lyricsService = {
  /**
   * Fetch lyrics using Lyrics.ovh API (free, no auth needed)
   */
  async fetchLyricsOvh(artist: string, title: string): Promise<Lyrics | null> {
    try {
      if (!artist || !title) return null;

      const response = await axios.get(
        `${LYRICS_API_BASE}/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`
      );

      if (response.data && response.data.lyrics) {
        return {
          title: title,
          artist: artist,
          lyrics: response.data.lyrics,
        };
      }
      return null;
    } catch (error) {
      console.error('Error fetching lyrics from Lyrics.ovh:', error);
      return null;
    }
  },

  /**
   * Fetch lyrics using Genius API (requires authentication)
   */
  async fetchLyricsGenius(artist: string, title: string): Promise<Lyrics | null> {
    try {
      if (!GENIUS_API_TOKEN || !artist || !title) {
        return null;
      }

      const searchResponse = await axios.get(
        `${GENIUS_API_BASE}/search`,
        {
          params: {
            q: `${title} ${artist}`,
          },
          headers: {
            Authorization: `Bearer ${GENIUS_API_TOKEN}`,
          },
        }
      );

      const hits = searchResponse.data.response.hits;
      if (hits.length === 0) return null;

      const songUrl = hits[0].result.url;

      // Note: Genius API doesn't provide lyrics directly via API
      // This would require scraping the HTML (not recommended)
      // For production, you should use a different service or have backend support

      return {
        title: title,
        artist: artist,
        lyrics: 'Lyrics available at: ' + songUrl,
        url: songUrl,
      };
    } catch (error) {
      console.error('Error fetching lyrics from Genius:', error);
      return null;
    }
  },

  /**
   * Main function to fetch lyrics (tries free API first)
   */
  async getLyrics(artist: string, title: string): Promise<Lyrics | null> {
    // Try free API first
    let lyrics = await this.fetchLyricsOvh(artist, title);
    
    // If free API fails and Genius token exists, try Genius
    if (!lyrics && GENIUS_API_TOKEN) {
      lyrics = await this.fetchLyricsGenius(artist, title);
    }

    return lyrics;
  },

  /**
   * Clean lyrics text (remove extra whitespace, normalize formatting)
   */
  cleanLyrics(lyrics: string): string {
    return lyrics
      .split('\n')
      .filter(line => line.trim().length > 0)
      .join('\n');
  },

  /**
   * Split lyrics into lines with timestamps (if available)
   */
  parseLyricLines(lyrics: string): string[] {
    return lyrics
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
  },
};
