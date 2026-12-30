import { DeskObjects } from './DeskObjects';
import { Link } from 'react-router-dom';
import { BINDINGS } from '@/lib/colors';

export interface PileBook {
  key: string;
  title: string;
  detail?: string;
  to: string;
}

const OFFSETS = ['mr-6 ml-0', 'ml-5 mr-1', 'ml-2 mr-9', 'ml-7 mr-3', 'ml-1 mr-5', 'ml-4 mr-0'];

/** Une pile de travaux reliés : chaque dos porte un vrai titre et ouvre le document. */
export const BookPile = ({ books }: { books: PileBook[] }) => (
  <div>
    <DeskObjects className="ml-6 h-20 sm:h-24" />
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
