import { buildPartId, type Group } from "./groups";

type GroupViewProps = { group: Group };

export function GroupView({ group }: GroupViewProps) {
  return (
    <section className="grid min-w-0 gap-6">
      <div className="grid gap-1">
        <h2 className="text-3xl font-bold">{group.title}</h2>
        <p className="text-text-muted">{group.note}</p>
      </div>
      {group.parts.map((part) => (
        // No frame on a phone, so the components have the width they have in the app.
        <div
          key={part.name}
          id={buildPartId(group, part)}
          className="grid min-w-0 scroll-mt-8 gap-4 border-t border-surface-high pt-5 md:rounded-xl md:border md:p-6"
        >
          <div className="grid gap-0.5">
            <h3 className="text-lg font-bold">{part.name}</h3>
            {part.note && <p className="text-sm text-text-muted">{part.note}</p>}
          </div>
          <part.Example />
        </div>
      ))}
    </section>
  );
}
