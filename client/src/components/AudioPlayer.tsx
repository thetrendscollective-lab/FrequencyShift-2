import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, Square } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface AudioPlayerProps {
  src?: string;
  frequency: number;
  name: string;
}

export function AudioPlayer({ src, frequency, name }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  // Web Audio API refs for tone generation
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedAtRef = useRef<number>(0);
  const remainingRef = useRef<number>(0);
  const timeoutRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  
  // Constants for tone generation
  const TONE_DURATION_MS = 5000; // 5 second tones
  const ATTACK_MS = 20;
  const RELEASE_MS = 50;
  const GAIN = 0.2;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      // Set duration for tone mode
      if (!src) {
        setDuration(TONE_DURATION_MS / 1000);
      }
      return;
    }

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      setProgress((audio.currentTime / audio.duration) * 100);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setProgress(0);
      setCurrentTime(0);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [src, TONE_DURATION_MS]);

  // Cleanup function for tone generation
  const cleanupTone = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    oscRef.current = null;
    gainRef.current = null;
    pausedAtRef.current = 0;
    startTimeRef.current = 0;
    remainingRef.current = 0;
  };

  // Progress tracking for tone generation
  const updateToneProgress = () => {
    if (!audioCtxRef.current || !isPlaying) return;
    
    const elapsedSeconds = audioCtxRef.current.currentTime - startTimeRef.current;
    const elapsedMs = elapsedSeconds * 1000;
    const currentTimeSeconds = Math.min(elapsedMs / 1000, TONE_DURATION_MS / 1000);
    
    setCurrentTime(currentTimeSeconds);
    setProgress((elapsedMs / TONE_DURATION_MS) * 100);
    
    if (elapsedMs < TONE_DURATION_MS) {
      rafRef.current = requestAnimationFrame(updateToneProgress);
    }
  };

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      cleanupTone();
    };
  }, []);

  const handlePlayPause = async () => {
    // File mode
    if (src) {
      const audio = audioRef.current;
      if (!audio) return;

      if (isPlaying) {
        audio.pause();
      } else {
        audio.play();
      }
      setIsPlaying(!isPlaying);
      return;
    }

    // Tone mode
    if (isPlaying) {
      // Pause tone
      if (audioCtxRef.current) {
        await audioCtxRef.current.suspend();
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        const elapsedSeconds = audioCtxRef.current.currentTime - startTimeRef.current;
        pausedAtRef.current = elapsedSeconds * 1000;
      }
      setIsPlaying(false);
    } else {
      // Play/Resume tone
      try {
        if (!audioCtxRef.current) {
          // Create new audio context
          audioCtxRef.current = new AudioContext();
          gainRef.current = audioCtxRef.current.createGain();
          oscRef.current = audioCtxRef.current.createOscillator();
          
          // Configure oscillator
          oscRef.current.type = 'sine';
          oscRef.current.frequency.value = frequency;
          
          // Connect nodes
          oscRef.current.connect(gainRef.current);
          gainRef.current.connect(audioCtxRef.current.destination);
          
          // Apply gain ramp for smooth start
          const now = audioCtxRef.current.currentTime;
          gainRef.current.gain.setValueAtTime(0, now);
          gainRef.current.gain.linearRampToValueAtTime(GAIN, now + ATTACK_MS / 1000);
          
          // Start oscillator
          oscRef.current.start();
        } else {
          // Resume existing context
          await audioCtxRef.current.resume();
        }
        
        // Calculate remaining time
        remainingRef.current = TONE_DURATION_MS - pausedAtRef.current;
        startTimeRef.current = audioCtxRef.current.currentTime - (pausedAtRef.current / 1000);
        
        // Schedule stop
        timeoutRef.current = window.setTimeout(() => {
          handleStop();
        }, remainingRef.current);
        
        // Start progress tracking
        rafRef.current = requestAnimationFrame(updateToneProgress);
        setIsPlaying(true);
      } catch (error) {
        console.error('Error playing tone:', error);
      }
    }
  };

  const handleStop = () => {
    // File mode
    if (src) {
      const audio = audioRef.current;
      if (!audio) return;

      audio.pause();
      audio.currentTime = 0;
      setIsPlaying(false);
      setProgress(0);
      setCurrentTime(0);
      return;
    }

    // Tone mode
    if (audioCtxRef.current && gainRef.current) {
      // Apply release ramp for smooth stop
      const now = audioCtxRef.current.currentTime;
      gainRef.current.gain.setValueAtTime(gainRef.current.gain.value, now);
      gainRef.current.gain.linearRampToValueAtTime(0, now + RELEASE_MS / 1000);
      
      setTimeout(() => {
        cleanupTone();
      }, RELEASE_MS);
    } else {
      cleanupTone();
    }
    
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-card border border-border rounded-lg p-4">
      {src && <audio ref={audioRef} src={src} preload="metadata" />}
      
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="font-semibold text-sm">{name}</div>
          <div className="text-xs text-muted-foreground">{frequency} Hz</div>
        </div>
        <div className="text-xs text-muted-foreground">
          {formatTime(currentTime)} / {formatTime(duration)}
        </div>
      </div>

      <Progress value={progress} className="mb-3" />

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={handlePlayPause}
          data-testid={`button-audio-play-${frequency}`}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4" />
          )}
        </Button>
        
        <Button
          size="sm"
          variant="outline"
          onClick={handleStop}
          disabled={!isPlaying}
          data-testid={`button-audio-stop-${frequency}`}
        >
          <Square className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
