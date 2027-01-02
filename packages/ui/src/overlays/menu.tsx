import { DropdownMenu } from "radix-ui";
import { type ReactElement, useRef } from "react";
import { Icon } from "../icons/icon";
import type { IconName } from "../icons/icon-list";
import { FLOATING_OPTION, FLOATING_PANEL } from "./floating-classes";

export type MenuOption = {
  label: string;
  icon?: IconName;
  // Leave it out for an option that only does something, such as "Sign out".
  isChosen?: boolean;
  onSelect: () => void;
};

export type MenuProps = {
  // One of our buttons. Its words also name the menu for screen readers.
  trigger: ReactElement;
  options: readonly MenuOption[];
};

function MenuRow({ label, icon, isChosen, onSelect }: MenuOption) {
  const content = (
    <>
      {icon && <Icon name={icon} />}
      {label}
    </>
  );
  if (isChosen === undefined) {
    return (
      <DropdownMenu.Item onSelect={onSelect} className={FLOATING_OPTION}>
        {content}
      </DropdownMenu.Item>
    );
  }
  return (
    <DropdownMenu.CheckboxItem checked={isChosen} onSelect={onSelect} className={FLOATING_OPTION}>
      {content}
      <DropdownMenu.ItemIndicator className="ms-auto text-brand-text">
        <Icon name="check" size={20} />
      </DropdownMenu.ItemIndicator>
    </DropdownMenu.CheckboxItem>
  );
}

export function Menu({ trigger, options }: MenuProps) {
  const panel = useRef<HTMLDivElement>(null);

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          ref={panel}
          align="start"
          sideOffset={8}
          collisionPadding={16}
          onCloseAutoFocus={(event) => {
            // Without this, the button takes the focus back from a page that was chosen here.
            const { activeElement, body } = document;
            const isTaken = activeElement !== body && !panel.current?.contains(activeElement);
            if (isTaken) event.preventDefault();
          }}
          className={`${FLOATING_PANEL} max-h-(--radix-dropdown-menu-content-available-height) min-w-52 overflow-y-auto rounded-lg p-1.5`}
        >
          {options.map((option, index) => (
            // Not the label: two people can have the same name.
            <MenuRow key={index} {...option} />
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
