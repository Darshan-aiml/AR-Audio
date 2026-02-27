import { useEffect, useState } from 'react';
import { useGestureStore } from '../gestureStore';

export function useArInteraction(ref: React.RefObject<HTMLElement>) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPinched, setIsPinched] = useState(false);

  const { x, y, isPinching } = useGestureStore();
  
  useEffect(() => {
    if (!ref.current) return;
    
    // Convert normalized coordinates (0-1) to screen pixels
    const screenX = x * window.innerWidth;
    const screenY = y * window.innerHeight;
    
    const rect = ref.current.getBoundingClientRect();
    
    const hovered = (
        screenX >= rect.left &&
        screenX <= rect.right &&
        screenY >= rect.top &&
        screenY <= rect.bottom
    );
    
    setIsHovered(hovered);
    setIsPinched(hovered && isPinching);
    
  }, [x, y, isPinching, ref]);

  return { isHovered, isPinched };
}
