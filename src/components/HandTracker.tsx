import { useEffect, useRef, useState } from 'react';
import Webcam from 'react-webcam';
import { useGestureStore } from '../gestureStore';
import { HandLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

// We need a model bundle. Using the official CDN.
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

export function HandTracker() {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number>();
  const [loaded, setLoaded] = useState(false);
  
  const setGesture = useGestureStore(state => state.setGesture);
  const setVolumeGesture = useGestureStore(state => state.setVolumeGesture);
  const setPinchStartX = useGestureStore(state => state.setPinchStartX);
  
  // Use refs for current state values to avoid closure issues
  const pinchStartXRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const init = async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/wasm"
      );
      handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 2
      });
      setLoaded(true);
    };
    init();
    
    return () => {
      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
      }
    }
  }, []);

  const predict = () => {
    if (
      handLandmarkerRef.current && 
      webcamRef.current && 
      webcamRef.current.video && 
      webcamRef.current.video.readyState === 4
    ) {
      const video = webcamRef.current.video;
      const startTimeMs = performance.now();
      const results = handLandmarkerRef.current.detectForVideo(video, startTimeMs);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      
      if (canvas && ctx) {
        // Match canvas size to video
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (results.landmarks && results.landmarks.length > 0) {
          // Process the first hand detected
          const landmarks = results.landmarks[0];
          
          // Gesture Logic
          // Index Tip: 8
          // Thumb Tip: 4
          const indexTip = landmarks[8];
          const thumbTip = landmarks[4];
          
          // Calculate distance for pinch
          const distance = Math.hypot(
            (indexTip.x - thumbTip.x),
            (indexTip.y - thumbTip.y)
          );
          
          // Dynamic threshold based on hand size (wrist to middle finger MCP)
          const wrist = landmarks[0];
          const middleMcp = landmarks[9];
          const handScale = Math.hypot(wrist.x - middleMcp.x, wrist.y - middleMcp.y);
          
          // Relaxed threshold for easier click
          const isPinching = distance < (handScale * 0.4); 
          
          // If mirrored, flip X
          const cursorX = 1 - indexTip.x; 
          const cursorY = indexTip.y;
          
          // Update gesture state
          setGesture(cursorX, cursorY, isPinching, isPinching ? 'pinch' : 'point', isPinching ? 0.8 : 0);
          
          // Volume control with pinch + horizontal movement
          if (isPinching) {
            // Record start position when pinch begins
            if (pinchStartXRef.current === undefined) {
              pinchStartXRef.current = cursorX;
              setPinchStartX(cursorX);
            }
            
            // Calculate horizontal delta (right = increase volume, left = decrease)
            if (pinchStartXRef.current !== undefined) {
              const delta = cursorX - pinchStartXRef.current;
              // More sensitive and granular control
              const volumeDelta = Math.max(-1, Math.min(1, delta * 3)); // Increased sensitivity
              setVolumeGesture(true, volumeDelta);
            }
          } else {
            // Pinch released - reset
            pinchStartXRef.current = undefined;
            setPinchStartX(undefined);
            setVolumeGesture(false, 0);
          }
        } else {
          setGesture(0.5, 0.5, false, 'none', 0);
          pinchStartXRef.current = undefined;
          setPinchStartX(undefined);
          setVolumeGesture(false, 0);
        }
      }
    }
    requestRef.current = requestAnimationFrame(predict);
  };

  useEffect(() => {
    if (loaded) {
      requestRef.current = requestAnimationFrame(predict);
    }
    return () => cancelAnimationFrame(requestRef.current!);
  }, [loaded]);

  return (
    <div className="absolute inset-0 z-0 pointer-events-none">
       <Webcam
         ref={webcamRef}
         audio={false}
         className="absolute inset-0 w-full h-full object-cover -scale-x-100"
         screenshotFormat="image/jpeg"
       />
       <canvas 
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-cover -scale-x-100"
       />
    </div>
  );
}
