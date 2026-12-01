import { useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { recordEvent } from '@/lib/analytics';

const formatTime = (seconds: number) => {
  if (!isFinite(seconds)) return '0:00';
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
};

export default function AudioPlayer({ url, episodeId }: { url: string; episodeId?: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const tracked = useRef(false);

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) audioRef.current.pause(); else audioRef.current.play();
  };

  const handlePlay = () => {
    setPlaying(true);
    if (episodeId && !tracked.current) { tracked.current = true; void recordEvent('podcast_play', '#podcast', { episode_id: episodeId }); }
  };

  return <div className="mt-4 flex items-center gap-4">
    <audio ref={audioRef} src={url} preload="metadata" onTimeUpdate={e => setProgress(e.currentTarget.currentTime)} onLoadedMetadata={e => setDuration(e.currentTarget.duration)} onPlay={handlePlay} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
    <button onClick={toggle} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-purple text-white transition hover:scale-105" aria-label={playing ? 'Pausar' : 'Reproducir'}>{playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button>
    <div className="flex-1">
      <div className="h-2 overflow-hidden rounded-full bg-black/10"><div className="h-full rounded-full bg-brand-pink" style={{ width: `${duration ? (progress / duration) * 100 : 0}%` }} /></div>
      <div className="mt-1 flex justify-between text-xs text-black/50"><span>{formatTime(progress)}</span><span>{formatTime(duration)}</span></div>
    </div>
  </div>;
}
