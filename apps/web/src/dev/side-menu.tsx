import { buildPartId, GROUPS } from "./groups";

const LINK =
  "pressable focus-ring flex min-h-11 items-center rounded-md px-3 aria-[current]:bg-brand-tint aria-[current]:font-bold aria-[current]:text-on-brand-tint";

type SideMenuProps = { openGroupId: string };

// Beside the page in a wide window, above it in a narrow one.
export function SideMenu({ openGroupId }: SideMenuProps) {
  return (
    <nav
      aria-label="Components"
      className="self-start lg:sticky lg:top-8 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto lg:p-1"
    >
      <ul className="flex flex-wrap gap-1 lg:grid">
        {GROUPS.map((group) => {
          const isOpen = group.id === openGroupId;

          return (
            <li key={group.id}>
              <a href={`#${group.id}`} aria-current={isOpen ? "page" : undefined} className={LINK}>
                {group.title}
              </a>
              {isOpen && (
                <ul className="ms-3 hidden border-s border-surface-high py-1 ps-2 lg:grid">
                  {group.parts.map((part) => (
                    <li key={part.name}>
                      <a href={`#${buildPartId(group, part)}`} className={`${LINK} text-sm`}>
                        {part.name}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
        <li>
          <a href="#all" aria-current={openGroupId === "all" ? "page" : undefined} className={LINK}>
            Everything
          </a>
        </li>
      </ul>
    </nav>
  );
}
