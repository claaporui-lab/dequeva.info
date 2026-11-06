export const MASCOT_SRC = '/images/mascot/Dequevito.png';
export const MASCOT_ALT = 'Dequevito, la mascota de De Qué Va';

export default function Mascot({ className = '' }: { className?: string }) {
  return <img src={MASCOT_SRC} alt={MASCOT_ALT} width={461} height={480} loading="lazy" className={`h-auto select-none object-contain ${className}`} />;
}
