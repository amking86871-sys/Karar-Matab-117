import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

interface UseVoiceSearchOptions {
  lang?: 'en' | 'ur';
  onTranscript?: (transcript: string, isFinal: boolean) => void;
}

export function useVoiceSearch({ lang = 'en', onTranscript }: UseVoiceSearchOptions = {}) {
  const [isRecording, setIsRecording] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const cleanupAudio = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {
        // ignore
      }
      audioCtxRef.current = null;
    }
    setAnalyser(null);
  }, []);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    cleanupAudio();
    setIsRecording(false);
  }, [cleanupAudio]);

  const startRecording = useCallback(async () => {
    stopRecording();
    setVoiceNote(null);
    setInterimTranscript('');
    setIsRecording(true);

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    const isAndroid =
      typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '');

    // 1. Capture live microphone stream for real-time AnalyserNode waveform bars.
    // On Android, holding getUserMedia simultaneously often locks the hardware mic
    // and causes SpeechRecognition to fail with audio-capture; skip getUserMedia
    // when SpeechRecognition is available on Android so voice transcription works reliably.
    if (!(isAndroid && SpeechCtor)) {
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          mediaStreamRef.current = stream;
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            if (ctx.state === 'suspended') {
              void ctx.resume().catch(() => {});
            }
            const source = ctx.createMediaStreamSource(stream);
            const node = ctx.createAnalyser();
            node.fftSize = 128;
            node.smoothingTimeConstant = 0.78;
            source.connect(node);
            audioCtxRef.current = ctx;
            setAnalyser(node);
          }
        }
      } catch {
        // Mic permission declined or unavailable; visualizer seamlessly runs harmonic fallback
      }
    }

    // 2. Start SpeechRecognition for live voice-to-search transcription
    if (!SpeechCtor) {
      setVoiceNote('Mic not supported on this browser — tap a quick prompt or type below.');
      setIsRecording(false);
      return;
    }

    try {
      const recog = new SpeechCtor();
      recog.lang = lang === 'ur' ? 'ur-PK' : 'en-US';
      recog.interimResults = true;
      recog.continuous = false;
      recognitionRef.current = recog;

      recog.onresult = (event) => {
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          if (res?.[0]?.transcript) {
            combined += res[0].transcript;
          }
          if (res?.isFinal) {
            hasFinal = true;
          }
        }
        const cleaned = combined.trim();
        if (cleaned) {
          setInterimTranscript(cleaned);
          onTranscriptRef.current?.(cleaned, hasFinal);
        }
      };

      recog.onerror = (ev) => {
        if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
          setVoiceNote('Microphone permission blocked — allow mic or tap a quick prompt below.');
        } else if (ev?.error === 'audio-capture') {
          setVoiceNote('No microphone detected on this LCD — tap a quick prompt or type below.');
        } else if (ev?.error && ev.error !== 'aborted' && ev.error !== 'no-speech') {
          setVoiceNote('Voice recognition unavailable — tap a quick prompt or type below.');
        }
        cleanupAudio();
        setIsRecording(false);
        recognitionRef.current = null;
      };

      recog.onend = () => {
        cleanupAudio();
        setIsRecording(false);
        recognitionRef.current = null;
      };

      recog.start();
    } catch {
      setVoiceNote('Tap Speak Again or choose a quick prompt below.');
      setIsRecording(false);
    }
  }, [cleanupAudio, lang, stopRecording]);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      void startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  useEffect(() => {
    return () => {
      stopRecording();
    };
  }, [stopRecording]);

  return {
    isRecording,
    interimTranscript,
    voiceNote,
    analyser,
    startRecording,
    stopRecording,
    toggleRecording,
    setVoiceNote,
  };
}
