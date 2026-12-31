export type BadgeProps = { children: string };

// One short word about the state of something, such as "Waiting".
export function Badge({ children }: BadgeProps) {
  return (
    <span className="inline-block rounded-sm bg-brand-tint px-2 py-0.5 text-xs font-bold whitespace-nowrap text-on-brand-tint">
      {children}
    </span>
  );
}
