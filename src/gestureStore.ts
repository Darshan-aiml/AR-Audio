import { create } from 'zustand';

export type HandType = 'left' | 'right' | 'unknown';

export interface HandGesture {
  x: number; // 0-1 relative to screen
  y: number; // 0-1 relative to screen
  isPinching: boolean;
  pinchStrength: number; // 0-1, how confident the pinch is
  gesture: 'none' | 'point' | 'pinch' | 'fist' | 'palm';
  handType: HandType;
  velocityX: number; // for gesture-based controls
  velocityY: number;
}

interface GestureState {
  // Primary hand (usually right hand or first detected)
  x: number;
  y: number;
  isPinching: boolean;
  pinchStrength: number;
  gesture: 'none' | 'point' | 'pinch' | 'fist' | 'palm';
  
  // Multi-hand support
  hands: HandGesture[];
  leftHand?: HandGesture;
  rightHand?: HandGesture;
  
  // Gesture intent detection
  isAdjustingVolume: boolean;
  isAdjustingTimeline: boolean;
  volumeGestureValue: number; // 0-1
  timelineGestureValue: number; // 0-1
  
  // Pinch volume control
  pinchStartX?: number; // Starting X position when pinch begins
  
  setGesture: (x: number, y: number, isPinching: boolean, gesture: string, pinchStrength: number) => void;
  setHands: (hands: HandGesture[]) => void;
  setVolumeGesture: (isActive: boolean, value: number) => void;
  setTimelineGesture: (isActive: boolean, value: number) => void;
  setPinchStartX: (x?: number) => void;
}

export const useGestureStore = create<GestureState>((set) => ({
  x: 0.5,
  y: 0.5,
  isPinching: false,
  pinchStrength: 0,
  gesture: 'none',
  hands: [],
  leftHand: undefined,
  rightHand: undefined,
  isAdjustingVolume: false,
  isAdjustingTimeline: false,
  volumeGestureValue: 0.5,
  timelineGestureValue: 0,
  pinchStartX: undefined,
  
  setGesture: (x, y, isPinching, gesture, pinchStrength = 0) => 
    set({ x, y, isPinching, gesture: gesture as 'none' | 'point' | 'pinch' | 'fist' | 'palm', pinchStrength }),
  
  setHands: (hands) => {
    const leftHand = hands.find(h => h.handType === 'left');
    const rightHand = hands.find(h => h.handType === 'right');
    const primaryHand = rightHand || hands[0];
    
    set({
      hands,
      leftHand,
      rightHand,
      x: primaryHand?.x || 0.5,
      y: primaryHand?.y || 0.5,
      isPinching: primaryHand?.isPinching || false,
      pinchStrength: primaryHand?.pinchStrength || 0,
      gesture: primaryHand?.gesture || 'none',
    });
  },
  
  setVolumeGesture: (isActive, value) => 
    set({ isAdjustingVolume: isActive, volumeGestureValue: value }),
  
  setTimelineGesture: (isActive, value) => 
    set({ isAdjustingTimeline: isActive, timelineGestureValue: value }),
  
  setPinchStartX: (x) => 
    set({ pinchStartX: x }),
}));
