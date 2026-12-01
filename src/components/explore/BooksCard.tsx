import { useState, type FormEvent } from 'react';
import { BookOpen } from 'lucide-react';
import Logo from '@/components/Logo';
import { ExploreError, ExploreLoading, ExploreShell } from '@/components/explore/ExploreShell';
import { requestJson, toApiRequestError, type ApiRequestError } from '@/lib/apiRequest';

type Book = { key: string; title: string; author: string; year: number | null; coverId: number | null };
type RawDoc = { key?: string; title?: string; author_name?: string[]; first_publish_year?: number; cover_i?: number };

const NO_RESULTS = 'No hemos encontrado resultados';

async function searchBooks(query: string): Promise<Book[]> {
  const data = await requestJson<{ docs?: RawDoc[] }>(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=8&fields=key,title,author_name,first_publish_year,cover_i`,
  );
  return (data.docs ?? []).slice(0, 8).map(doc => ({
    key: doc.key ?? '',
    title: doc.title ?? '',
    author: Array.isArray(doc.author_name) ? (doc.author_name[0] ?? '') : '',
    year: typeof doc.first_publish_year === 'number' ? doc.first_publish_year : null,
    coverId: typeof doc.cover_i === 'number' ? doc.cover_i : null,
  }));
}

export default function BooksCard({ onUse }: { onUse: () => Promise<boolean> }) {
  const [query, setQuery] = useState('');
  const [books, setBooks] = useState<Book[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiRequestError | null>(null);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (query.trim().length < 2 || !(await onUse())) return;
    setError(null); setLoading(true);
    try {
      setBooks(await searchBooks(query.trim()));
    } catch (err) {
      setBooks(null);
      setError(toApiRequestError(err));
    } finally { setLoading(false); }
  };

  return <ExploreShell
    wide
    title="Libros y autores"
    icon={<BookOpen size={20} />}
    source={{ label: 'Open Library', url: 'https://openlibrary.org/' }}
    intro="¿Buscas tu próxima lectura? Pon un título o un autor y yo te lo encuentro."
    tip="Escribe un título o un autor. Verás hasta 8 resultados, y al pulsar una portada se abre su ficha."
  >
    <form onSubmit={search} className="flex gap-3">
      <label htmlFor="books-search" className="sr-only">Buscar libro</label>
      <input id="books-search" value={query} onChange={event => setQuery(event.target.value)} className="input" placeholder="Título o autor" />
      <button type="submit" disabled={loading} className="btn shrink-0 bg-brand-ink text-white disabled:opacity-60">Buscar</button>
    </form>

    <div className="mt-6">
      {loading && <ExploreLoading />}
      {!loading && error && <ExploreError detail={error.detail} />}
      {!loading && !error && books && books.length === 0 && <p className="text-sm text-black/60">{NO_RESULTS}</p>}
      {!loading && !error && books && books.length > 0 && <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {books.map(book => <li key={book.key}>
          <a href={`https://openlibrary.org${book.key}`} target="_blank" rel="noopener noreferrer" className="group block">
            <div className="aspect-[2/3] overflow-hidden rounded-2xl shadow-card transition group-hover:-translate-y-1">
              {book.coverId
                ? <img src={`https://covers.openlibrary.org/b/id/${book.coverId}-M.jpg`} alt={book.title} className="h-full w-full object-cover" loading="lazy" />
                : <div className="flex h-full w-full items-center justify-center bg-brand-lavender"><Logo compact /></div>}
            </div>
            <p className="mt-3 line-clamp-2 text-sm font-extrabold leading-tight">{book.title}</p>
            <p className="mt-1 truncate text-xs text-black/60">{[book.author, book.year].filter(Boolean).join(' · ')}</p>
          </a>
        </li>)}
      </ul>}
    </div>
  </ExploreShell>;
}
