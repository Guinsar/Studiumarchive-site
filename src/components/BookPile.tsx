import { Link } from 'react-router-dom';

export interface PileBook {
  key: string;
  title: string;
  detail?: string;
  to: string;
}

// Couleurs des reliures cartonnées que l'on voit sur les mémoires soutenus.
const BINDINGS = ['#1d4ed8', '#be123c', '#047857', '#c2410c', '#6d28d9', '#0f766e'];
const OFFSETS = ['mr-6 ml-0', 'ml-5 mr-1', 'ml-2 mr-9', 'ml-7 mr-3', 'ml-1 mr-5', 'ml-4 mr-0'];

/** Une pile de travaux reliés : chaque dos porte un vrai titre et ouvre le document. */
export const BookPile = ({ books }: { books: PileBook[] }) => (
  <div>
    <svg viewBox="0 0 320 92" className="ml-6 block h-20 sm:h-24" aria-hidden="true">
      {/* plante */}
      <path d="M46 52C40 30 24 22 10 24c4 16 18 26 36 28Z" fill="#059669" />
      <path d="M46 52C44 26 52 10 66 4c8 18 0 38-20 48Z" fill="#047857" />
      <path d="M46 52c6-16 20-24 36-20-4 14-18 22-36 20Z" fill="#10b981" />
      <path d="M26 52h40l-5 40H31Z" fill="#be123c" />
      <path d="M22 48h48v11H22Z" fill="#9f1239" />
      {/* tasse */}
      <path d="M152 58h12a13 13 0 0 1 0 26h-12" fill="none" stroke="#1d4ed8" strokeWidth="7" />
      <path d="M104 48h52v30a14 14 0 0 1-14 14h-24a14 14 0 0 1-14-14Z" fill="#1d4ed8" />
      <path d="M104 60h52v9h-52Z" fill="#fff7e0" />
      <path d="M120 38c-8-9 8-13 0-24M140 38c-8-9 8-13 0-24" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </svg>
    <ul className="border-b-8 border-[#1e2a5e]">
      {books.map((book, index) => (
        <li
          key={book.key}
          // La pile se pose du bas vers le haut, une seule fois.
          style={{ animationDelay: `${(books.length - 1 - index) * 80}ms` }}
          className={`motion-safe:animate-book-drop ${OFFSETS[index % OFFSETS.length]}`}
        >
          <Link
            to={book.to}
            style={{ backgroundColor: BINDINGS[index % BINDINGS.length] }}
            className="mb-0.5 flex min-h-14 items-stretch rounded-l-md rounded-r-sm text-white motion-safe:transition-transform motion-safe:hover:-translate-x-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e2a5e]"
          >
            <span aria-hidden="true" className="ml-3 w-1.5 shrink-0 bg-[#ffc93c]" />
            <span className="flex min-w-0 flex-1 flex-col justify-center px-4 py-2">
              <span className="line-clamp-2 font-display text-base font-semibold leading-snug">{book.title}</span>
              {book.detail && <span className="block truncate text-sm text-white/90">{book.detail}</span>}
            </span>
            <span aria-hidden="true" className="mr-3 w-1.5 shrink-0 bg-[#ffc93c]" />
          </Link>
        </li>
      ))}
    </ul>
  </div>
);
