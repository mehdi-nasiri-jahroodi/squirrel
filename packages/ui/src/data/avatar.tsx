export type AvatarProps = { name: string };

// Hidden from screen readers, because the name itself is always beside it.
export function Avatar({ name }: AvatarProps) {
  // Spread, so a letter made of two code units is not cut in half.
  const letter = [...name.trim()].at(0)?.toLocaleUpperCase();

  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-md bg-brand-tint font-bold text-on-brand-tint"
    >
      {letter}
    </span>
  );
}
