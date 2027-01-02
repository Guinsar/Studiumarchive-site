import { useAdage } from '@/hooks/usePhrase';

/** Un adage juridique au hasard, avec son sens. */
export const Adage = () => {
  const { latin, sens } = useAdage();
  return (
    <figure className="forme-pli bg-[#1e2a5e] px-6 py-8 text-white sm:px-10">
      <p lang="la" className="break-words pr-6 font-display text-2xl leading-snug sm:text-3xl">{latin}</p>
      <figcaption className="mt-2">{sens}</figcaption>
    </figure>
  );
};
