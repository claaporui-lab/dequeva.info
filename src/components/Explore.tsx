import { useCallback } from 'react';
import BooksCard from '@/components/explore/BooksCard';
import CountryCard from '@/components/explore/CountryCard';
import QuakesCard from '@/components/explore/QuakesCard';
import SportsCard from '@/components/explore/SportsCard';
import Mascot from '@/components/Mascot';
import { claimGuestUse } from '@/lib/freeUsage';
import type { GuestFeature } from '@/lib/freeUsage';

export default function Explore({ isMember, onRequireMember }: { isMember: boolean; onRequireMember: () => void }) {
  const allowFeature = useCallback(async (feature: GuestFeature) => {
    if (isMember) return true;
    const allowed = await claimGuestUse(feature);
    if (!allowed) onRequireMember();
    return allowed;
  }, [isMember, onRequireMember]);

  return <section id="explora" className="section-wrap py-10 md:py-16">
    <div className="flex items-end justify-between gap-6"><div><p className="eyebrow">Datos abiertos</p><h2 className="section-title">Explora</h2><p className="mt-4 text-lg text-black/65">El mundo en datos, en directo</p></div><Mascot posture="searching" className="h-[132px] w-auto md:h-[220px]" /></div>
    <div className="mt-10 grid gap-5 md:grid-cols-2">
      <QuakesCard onUse={() => allowFeature('explora-quakes')} />
      <SportsCard onUse={() => allowFeature('explora-sports')} />
      <BooksCard onUse={() => allowFeature('explora-books')} />
      <CountryCard onUse={() => allowFeature('explora-countries')} />
    </div>
  </section>;
}
