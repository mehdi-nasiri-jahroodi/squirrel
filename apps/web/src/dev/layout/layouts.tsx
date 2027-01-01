import {
  Button,
  IconButton,
  ListGroup,
  ListRow,
  Menu,
  PageHeader,
  ResponsivePopover,
} from "@squirrel/ui";
import { useState } from "react";
import { ExpenseForm } from "./expense-form";

type FramesProps = { address: string; title: string };

// A phone and a wide window beside each other. The wide one is drawn smaller to fit.
function Frames({ address, title }: FramesProps) {
  return (
    <div className="grid gap-4">
      <a
        href={address}
        target="_blank"
        rel="noreferrer"
        className="focus-ring justify-self-start rounded-md font-bold text-brand-text"
      >
        Open in its own window
      </a>
      <iframe
        src={address}
        title={`${title} on a phone`}
        loading="lazy"
        className="h-160 w-full max-w-90 rounded-lg border border-surface-high"
      />
      <div className="hidden h-140 overflow-hidden rounded-lg border border-surface-high md:block">
        <iframe
          src={address}
          title={`${title} in a wide window`}
          loading="lazy"
          className="h-[150%] w-[150%] origin-top-left scale-[0.6667] rtl:origin-top-right"
        />
      </div>
    </div>
  );
}

export function AppFrames() {
  return <Frames address="/dev/kitchen-sink/page" title="The app frame" />;
}

export function SplitLayouts() {
  return <Frames address="/dev/kitchen-sink/page?sign-in" title="Signing in" />;
}

const HOMES = ["Our home", "Beach house"].map((label) => ({
  label,
  isChosen: label === "Our home",
  onSelect: () => {},
}));

export function PageHeaders() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="January 2027"
        isTitleOpen={isOpen}
        onTitleClick={() => setIsOpen(!isOpen)}
        titleActions={
          <div className="hidden gap-2 md:flex">
            <IconButton variant="neutral" icon="chevron_left" label="Previous month" />
            <IconButton variant="neutral" icon="chevron_right" label="Next month" />
          </div>
        }
        actions={<IconButton variant="neutral" icon="search" label="Search expenses" />}
      />
      <PageHeader
        title="Categories"
        onBack={() => setIsOpen(false)}
        actions={<IconButton variant="tonal" icon="add" label="Add a category" />}
      />
      <PageHeader
        title="Budgets"
        // Only in a narrow window.
        above={{
          title: "Our home",
          menu: (button) => <Menu trigger={button} options={HOMES} />,
        }}
      />
      <PageHeader
        title="Our home"
        titleMenu={(button) => (
          <ResponsivePopover
            title="Your homes"
            trigger={button}
            isOpen={isMenuOpen}
            onOpenChange={setIsMenuOpen}
          >
            <ListGroup>
              {["Our home", "Beach house"].map((name) => (
                <ListRow
                  key={name}
                  title={name}
                  isChosen={name === "Our home"}
                  onClick={() => setIsMenuOpen(false)}
                />
              ))}
            </ListGroup>
          </ResponsivePopover>
        )}
      />
    </div>
  );
}

export function Forms() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <Button icon="add" onClick={() => setIsOpen(true)}>
        Open the form
      </Button>
      <ExpenseForm isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </div>
  );
}
