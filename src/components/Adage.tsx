import { useAdage } from '@/hooks/usePhrase';

/** Un adage juridique au hasard, avec son sens. */
export const Adage = () => {
  const { latin, sens } = useAdage();
  return (
    <figure className="rounded-3xl bg-[#1e2a5e] px-6 py-8 text-white sm:px-10">
      <figcaption className="font-semibold text-[#ffc93c]">Un adage au hasard</figcaption>
      <p lang="la" className="mt-2 break-words font-display text-2xl leading-snug sm:text-3xl">{latin}</p>
      <p className="mt-2">{sens}</p>
    </figure>
  );
};
