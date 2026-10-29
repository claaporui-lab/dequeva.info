import type { EpisodeType } from '@/lib/types';

export const formatDate = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatDuration = (minutes: number | null) => (minutes ? `${minutes} min` : '');

export const episodeTypeLabel: Record<EpisodeType, string> = { tertulia: 'Tertulia', debate: 'Debate', tema: 'Tema concreto' };

export function timeAgo(date: string) {
  const mins = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  return `hace ${Math.floor(hours / 24)} d`;
}

export const clockTime = (date: string) => new Date(date).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
