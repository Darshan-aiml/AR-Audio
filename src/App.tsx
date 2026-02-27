import { HandTracker } from './components/HandTracker';
import { MusicPlayer } from './components/MusicPlayer';
import { FloatingLyrics } from './components/FloatingLyrics';
import { useGestureStore } from './gestureStore';

function App() {
  const { x, y, isPinching } = useGestureStore();
  
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black">
      {/* 1. Camera Feed & Hand Tracking */}
      <HandTracker />
      
      {/* 2. AR UI Layer */}
      <div className="absolute inset-0 z-10 pointer-events-none">
          {/* Floating Music Player Window */}
          <MusicPlayer />
          
          {/* Hand Cursor Visualization (for feedback) */}
          <div 
            className="fixed w-6 h-6 rounded-full bg-white/50 border-2 border-white pointer-events-none transition-transform duration-75 z-[9999]"
            style={{ 
                left: 0, 
                top: 0,
                transform: `translate3d(${x * window.innerWidth}px, ${y * window.innerHeight}px, 0) scale(${isPinching ? 0.8 : 1})`,
                backgroundColor: isPinching ? 'rgba(255, 100, 100, 0.8)' : 'rgba(255, 255, 255, 0.5)'
            }}
          />
      </div>
      
      {/* 3. Floating Lyrics on Right Side */}
      <FloatingLyrics />

      {/* Instructions Overlay */}
      <div className="absolute bottom-4 left-4 text-white/50 text-xs pointer-events-none z-20">
         <p>Point with Index Finger to move cursor.</p>
         <p>Pinch Index & Thumb to Click or Drag.</p>
      </div>
    </div>
  );
}

export default App;
