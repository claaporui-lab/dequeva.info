export const logo = '/657FA288-9F7F-4D57-9DFB-3D3D464C382E.png';

export default function Logo({ compact = false }: { compact?: boolean }) {
  return <div className={`relative shrink-0 overflow-hidden rounded-full bg-brand-orange ${compact ? 'h-10 w-10' : 'h-36 w-36 md:h-52 md:w-52'}`} aria-label="Logo de De Qué Va"><img src={logo} alt="De Qué Va" className="absolute max-w-none" style={{ width: '167%', left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }} /></div>;
}
