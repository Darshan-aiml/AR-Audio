# 🎵 AR Music Player with NLP Lyrics Analysis - Quick Start Guide

## ✨ What's New

Your music player has been transformed into an **AI-powered NLP project** that:
- 🎼 Displays song lyrics automatically
- 🧠 Analyzes lyrics using Natural Language Processing
- 💭 Detects sentiment, emotions, themes, and keywords
- 🎨 Beautiful, interactive UI with smooth animations

## 🚀 Getting Started

### 1. **Install & Run**
```bash
npm install
npm run dev
```

### 2. **Load Music Files**
- Click the upload (📤) button in the Music Player
- Select audio files (MP3, WAV, etc.)
- Make sure files have ID3 tags with artist and title

### 3. **View Lyrics & Analysis**
- Click the **📖 Lyrics** button in the Music Player
- A full-screen panel opens with lyrics and AI analysis
- Click the **🧠 Analysis** tab to see NLP insights

## 🎯 Features

### **Lyrics Display** 📖
- Shows complete song lyrics
- Auto-fetches when song changes
- Smooth scrolling and animations

### **AI Analysis** 🧠

#### **Sentiment Analysis**
Shows how positive/negative the song is:
- **Very Positive** (uplifting, joyful songs)
- **Positive** (cheerful, hopeful)
- **Neutral** (balanced)
- **Negative** (sad, melancholic)
- **Very Negative** (angry, dark)

#### **Emotional Tones** 💭
Detects:
- Melancholic
- Joyful
- Passionate
- Angry
- Hopeful
- Nostalgic
- Defiant
- Introspective

#### **Themes** 🎭
Identifies song themes:
- Love & Romance ❤️
- Heartbreak & Loss 💔
- Dreams & Aspiration 🌟
- Struggle & Overcoming 💪
- Party & Celebration 🎉
- Life & Nature 🌿
- Friendship & Loyalty 👥
- Freedom & Independence 🦅

#### **Keywords** 🔑
Most important words in the lyrics

#### **Statistics** 📊
- Total word count
- Unique words
- Average word length
- Vocabulary diversity

## 🎮 Hand Gesture Controls

- **Point** with index finger to interact with UI
- **Pinch** thumb and index finger to:
  - Click buttons
  - Drag the music player window
  - Open/close lyrics panel

## 📁 Project Structure

```
src/
├── services/
│   ├── lyricsService.ts      # Fetches lyrics from APIs
│   └── nlpService.ts         # NLP analysis engine
├── hooks/
│   ├── useLyricsManager.ts   # Lyrics caching & prefetching
│   └── useArInteraction.ts   # Hand gesture handling
├── components/
│   ├── LyricsDisplay.tsx     # Main lyrics/analysis panel
│   ├── MusicPlayer.tsx       # Music playback controls
│   └── HandTracker.tsx       # Hand detection
├── store.ts                   # Global state (Zustand)
└── App.tsx                    # Main app
```

## 🔧 Configuration

### **Optional: Genius API Integration**
To enable Genius API (in addition to free API):

1. Get free API key: https://genius.com/api-clients
2. Create `.env` file:
```env
VITE_GENIUS_API_TOKEN=your_token_here
```
3. Restart dev server

The app works without this - it uses free Lyrics.ovh API by default.

## 💡 Pro Tips

### **Best Results With:**
- Well-known songs (better lyrics availability)
- Correct artist/title metadata in audio files
- Songs in English (NLP optimized for English)

### **Keyboard Shortcuts**
- `Esc` → Close lyrics panel
- Click outside lyrics panel → Close it

### **Performance**
- Lyrics are cached for 24 hours
- Next song's lyrics are pre-fetched automatically
- Smooth animations even on lower-end devices

## 🐛 Troubleshooting

### Lyrics not showing?
✓ Check artist name and song title in file metadata (use a tag editor)
✓ Try with a popular song first
✓ Check internet connection for API calls

### Analysis incomplete?
→ Some songs may have limited lyrics
→ Very short songs give minimal analysis
→ Refreshes automatically when you skip songs

### Performance issues?
→ Clear cache: Reload the page
→ Close lyrics panel to free up memory

## 📚 NLP Technologies Used

- **compromise** - JavaScript NLP library
- **Lyrics.ovh API** - Free lyrics source
- **Zustand** - State management
- **Framer Motion** - Smooth animations

## 🎯 Example Workflows

### **Analyze a Breakup Song**
1. Load a sad song
2. Click 📖 Lyrics button
3. Switch to 🧠 Analysis tab
4. See negative sentiment & melancholic tone

### **Study Song Vocabulary**
1. Open lyrics panel
2. Check statistics tab
3. See word count & vocabulary diversity
4. Good for ESL practice!

### **Find Songs by Mood**
1. Load multiple songs
2. Quickly check Analysis tab for each
3. Find songs matching your mood

## 🚀 Next Steps

- Load your favorite songs
- Explore the analysis
- Notice patterns in your favorite artists
- Have fun with the NLP analysis!

## 📞 Support

See `NLP_FEATURES.md` for detailed documentation on all features.

---

**Happy music listening! 🎵**
