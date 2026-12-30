import { Link } from 'react-router-dom';

export interface PileBook {
  key: string;
  title: string;
  detail?: string;
  to: string;
}

// Couleurs des reliures cartonnées que l'on voit sur les mémoires soutenus.
const BINDINGS = ['#1e3a8a', '#7f1d3a', '#14532d', '#92400e', '#312e81', '#134e4a'];
const OFFSETS = ['mr-6 ml-0', 'ml-5 mr-1', 'ml-2 mr-9', 'ml-7 mr-3', 'ml-1 mr-5', 'ml-4 mr-0'];

/** Une pile de travaux reliés : chaque dos porte un vrai titre et ouvre le document. */
export const BookPile = ({ books }: { books: PileBook[] }) => (
  <ul className="border-b-8 border-slate-300">
    {books.map((book, index) => (
      <li key={book.key} className={OFFSETS[index % OFFSETS.length]}>
        <Link
          to={book.to}
          style={{ backgroundColor: BINDINGS[index % BINDINGS.length] }}
          className="mb-0.5 flex min-h-14 items-stretch rounded-l-md rounded-r-sm text-white motion-safe:transition-transform motion-safe:hover:-translate-x-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-academic-gold"
        >
          <span aria-hidden="true" className="ml-3 w-1.5 shrink-0 bg-academic-gold" />
          <span className="flex min-w-0 flex-1 flex-col justify-center px-4 py-2">
            <span className="line-clamp-2 font-display text-base font-semibold leading-snug">{book.title}</span>
            {book.detail && <span className="block truncate text-sm text-white/80">{book.detail}</span>}
          </span>
          <span aria-hidden="true" className="mr-3 w-1.5 shrink-0 bg-academic-gold" />
        </Link>
      </li>
    ))}
  </ul>
);
