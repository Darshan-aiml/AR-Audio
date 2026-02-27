import axios from 'axios';

export interface TranscriptionResult {
  text: string;
  confidence: number;
  language: string;
}

export interface TranscriptionChunk {
  timestamp: number;
  text: string;
  confidence: number;
}

/**
 * Transcription Service - Auto-generate lyrics from audio
 * Supports multiple transcription backends
 */
export const transcriptionService = {
  /**
   * Transcribe audio using Web Speech API (browser-native)
   * Works in real-time as audio plays
   */
  transcribeAudioWithWebSpeech(
    audioElement: HTMLAudioElement,
    onChunk: (chunk: TranscriptionChunk) => void,
    onComplete: (result: TranscriptionResult) => void,
    onError: (error: string) => void
  ): void {
    // @ts-ignore - Web Speech API types
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      onError('Web Speech API not supported in this browser');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.language = 'en-US';

    let fullTranscript = '';
    let interimTranscript = '';
    let startTime = Date.now();
    const chunks: TranscriptionChunk[] = [];

    recognition.onstart = () => {
      console.log('Transcription started');
    };

    recognition.onresult = (event: any) => {
      interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        const confidence = event.results[i][0].confidence;

        if (event.results[i].isFinal) {
          fullTranscript += transcript + ' ';
          chunks.push({
            timestamp: Date.now() - startTime,
            text: transcript,
            confidence: confidence || 0.9,
          });

          onChunk({
            timestamp: audioElement.currentTime,
            text: transcript,
            confidence: confidence || 0.9,
          });
        } else {
          interimTranscript += transcript;
        }
      }
    };

    recognition.onerror = (event: any) => {
      onError(`Transcription error: ${event.error}`);
    };

    recognition.onend = () => {
      console.log('Transcription complete');
      onComplete({
        text: fullTranscript.trim(),
        confidence: chunks.length > 0 
          ? chunks.reduce((sum, c) => sum + c.confidence, 0) / chunks.length 
          : 0,
        language: 'en-US',
      });
    };

    recognition.start();

    // Stop recognition when audio ends
    const stopTranscription = () => {
      if (audioElement) {
        audioElement.removeEventListener('ended', stopTranscription);
      }
      recognition.stop();
    };

    audioElement.addEventListener('ended', stopTranscription);
  },

  /**
   * Extract audio context for speech recognition
   * Splits audio into manageable chunks for better recognition
   */
  async* streamAudioChunks(
    audioElement: HTMLAudioElement,
    _chunkDuration: number = 5 // seconds
  ): AsyncGenerator<ArrayBuffer> {
    // This requires Web Audio API setup
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const source = audioContext.createMediaElementSource(audioElement);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;

    source.connect(analyser);
    analyser.connect(audioContext.destination);

    // Simplified chunk generation
    // In production, you'd implement proper audio buffer collection
    yield new ArrayBuffer(0);
  },

  /**
   * Alternative: Use external transcription API (AssemblyAI, Google Cloud Speech, etc.)
   * Requires API key in environment variables
   */
  async transcribeAudioViaAPI(
    audioFileUrl: string,
    _apiKey?: string
  ): Promise<TranscriptionResult> {
    try {
      // Example using a hypothetical API endpoint
      const response = await axios.post('/api/transcribe', {
        audioUrl: audioFileUrl,
        language: 'en',
      });

      return {
        text: response.data.transcript,
        confidence: response.data.confidence || 0.9,
        language: 'en-US',
      };
    } catch (error) {
      console.error('Error transcribing audio via API:', error);
      throw error;
    }
  },

  /**
   * Fallback: Extract metadata words and create basic transcription template
   * Used when full transcription is not available
   */
  generateBasicTranscription(
    artist: string,
    title: string,
    duration: number
  ): TranscriptionResult {
    // Create a basic template suggesting the user enable transcription
    const template = `[${artist} - ${title}]\n\n[Song plays for ${Math.round(duration / 60)}:${String(Math.round(duration % 60)).padStart(2, '0')}]\n\nEnable Web Speech API in your browser to auto-transcribe lyrics from the playing audio.`;

    return {
      text: template,
      confidence: 0,
      language: 'en-US',
    };
  },

  /**
   * Clean and format transcribed text
   */
  cleanTranscription(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Remove extra whitespace
      .trim();
  },

  /**
   * Check browser support for transcription
   */
  checkBrowserSupport(): {
    webSpeechAPI: boolean;
    mediaRecorder: boolean;
    audioContext: boolean;
  } {
    return {
      webSpeechAPI: !!(
        (window as any).SpeechRecognition || 
        (window as any).webkitSpeechRecognition
      ),
      mediaRecorder: !!(window as any).MediaRecorder,
      audioContext: !!(
        (window as any).AudioContext || 
        (window as any).webkitAudioContext
      ),
    };
  },
};
