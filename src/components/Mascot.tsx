const MASCOT_SOURCES = {
  default: '/images/mascot/Dequevito.png',
  sleeping: '/images/mascot/dequeviro_dormido.png',
  searching: '/images/mascot/Dequevito_con_lupa.png',
  reading: '/images/mascot/Dequevito_leyendo.png',
} as const;

export const MASCOT_ALT = 'Dequevito, la mascota de De Qué Va';

type MascotProps = { className?: string; posture?: keyof typeof MASCOT_SOURCES; loading?: 'eager' | 'lazy' };

export default function Mascot({ className = '', posture = 'default', loading = 'lazy' }: MascotProps) {
  return <img src={MASCOT_SOURCES[posture]} alt={MASCOT_ALT} loading={loading} className={`h-auto select-none object-contain ${className}`} />;
}
