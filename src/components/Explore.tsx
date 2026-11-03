import ApodCard from '@/components/explore/ApodCard';
import BooksCard from '@/components/explore/BooksCard';
import CountryCard from '@/components/explore/CountryCard';
import QuakesCard from '@/components/explore/QuakesCard';
import SportsCard from '@/components/explore/SportsCard';

export default function Explore() {
  return <section id="explora" className="section-wrap py-10 md:py-16">
    <p className="eyebrow">Datos abiertos</p>
    <h2 className="section-title">Explora</h2>
    <p className="mt-4 text-lg text-black/65">El mundo en datos, en directo</p>
    <div className="mt-10 grid gap-5 md:grid-cols-2">
      <ApodCard />
      <QuakesCard />
      <SportsCard />
      <BooksCard />
      <CountryCard />
    </div>
  </section>;
}
