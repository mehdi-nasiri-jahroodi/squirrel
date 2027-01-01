import { Icon, ListRow } from "@squirrel/ui";

type AddRowProps = { title: string; onClick: () => void };

// The last row of a list whose other rows start with an Avatar.
export function AddRow({ title, onClick }: AddRowProps) {
  return (
    <ListRow
      // As wide as an Avatar, so all names start at the same place.
      leading={
        <span className="grid w-10 shrink-0 place-items-center">
          <Icon name="add" />
        </span>
      }
      title={title}
      isCommand
      onClick={onClick}
    />
  );
}
