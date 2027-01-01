import {
  Amount,
  AppFrame,
  BottomBar,
  BottomSheet,
  Button,
  DirectionProvider,
  IconButton,
  ListGroup,
  ListRow,
  Menu,
  type NavLinkProps,
  PageHeader,
  SectionHeader,
  SplitLayout,
  Stat,
  ToastProvider,
  TopBar,
  WavyBar,
} from "@squirrel/ui";
import { useState } from "react";
import { CATEGORIES, euros } from "../sample-data";
import { ExpenseForm } from "./expense-form";
import { useOuterLook } from "./use-outer-look";

const PAGES = [
  { label: "Month", icon: "home" },
  { label: "Expenses", icon: "receipt_long" },
  { label: "Budgets", icon: "donut_small" },
] as const;
// On a phone, these are under "More".
const MORE_PAGES = [
  { label: "Recurring", icon: "event_repeat" },
  { label: "Report", icon: "bar_chart" },
  { label: "Members", icon: "group" },
  { label: "Categories", icon: "category" },
  { label: "Settings", icon: "settings" },
] as const;
const WEB_PAGES = ["Month", "Expenses", "Budgets", "Recurring", "Report"];

function MonthPage() {
  const [isChoosing, setIsChoosing] = useState(false);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="January 2027"
        isTitleOpen={isChoosing}
        onTitleClick={() => setIsChoosing(!isChoosing)}
        titleActions={
          <div className="hidden gap-2 md:flex">
            <IconButton variant="neutral" icon="chevron_left" label="Month before" />
            <IconButton variant="neutral" icon="chevron_right" label="Month after" />
          </div>
        }
        actions={
          <div className="md:hidden">
            <IconButton variant="neutral" icon="person" label="Profile" />
          </div>
        }
      />
      <SplitLayout
        panel={
          <div className="grid gap-6">
            <Stat label="Left this month">
              <Amount size="huge" hideZeroDecimals money={euros(104200)} />
            </Stat>
            <WavyBar
              label="€1,958 spent, €542 safe to spend, €500 savings"
              parts={[
                { value: 1958, color: "strong" },
                { value: 542, color: "faint" },
                { value: 500, color: "accent" },
              ]}
            />
          </div>
        }
      >
        <div className="grid gap-3">
          <SectionHeader title="Latest" />
          <Expenses count={8} />
        </div>
      </SplitLayout>
    </div>
  );
}

function Expenses({ count }: { count: number }) {
  return (
    <ListGroup>
      {Array.from({ length: count }, (_, index) => {
        const { icon, label } = CATEGORIES[index % 2 === 0 ? 0 : 1];
        return (
          <ListRow
            key={index}
            icon={icon}
            title={`Expense ${index + 1}`}
            help={label}
            // Does nothing here. In the app it opens the expense.
            onClick={() => {}}
            value={<Amount money={euros(1200 + index * 310)} />}
          />
        );
      })}
    </ListGroup>
  );
}

type MoreSheetProps = { isOpen: boolean; onClose: () => void; onChoose: (page: string) => void };

// Large buttons for the two pages used most, rows for the others.
function MoreSheet({ isOpen, onClose, onChoose }: MoreSheetProps) {
  const choose = (page: string) => {
    onClose();
    onChoose(page);
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="More">
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-2">
          {MORE_PAGES.slice(0, 2).map(({ label, icon }) => (
            <Button
              key={label}
              variant="tonal"
              size="large"
              icon={icon}
              onClick={() => choose(label)}
            >
              {label}
            </Button>
          ))}
        </div>
        <ListGroup>
          {MORE_PAGES.slice(2).map(({ label, icon }) => (
            <ListRow key={label} icon={icon} title={label} hasArrow onClick={() => choose(label)} />
          ))}
          <ListRow icon="logout" title="Sign out" onClick={onClose} />
        </ListGroup>
      </div>
    </BottomSheet>
  );
}

function SignInPage() {
  return (
    <main>
      <SplitLayout
        kind="full_screen"
        panel={
          <div className="flex h-full min-h-80 flex-col justify-end gap-3 lg:p-6">
            <h1 className="text-4xl font-bold font-stretch-112%">Know where the month is going</h1>
            <p>One calm place for your family’s spending.</p>
          </div>
        }
      >
        <div className="grid gap-4">
          <h2 className="text-2xl font-bold">Sign in</h2>
          <Button variant="outlined" size="large">
            Continue
          </Button>
          <p className="text-sm text-text-muted">
            Your name and email are used only to sign you in.
          </p>
        </div>
      </SplitLayout>
    </main>
  );
}

function FramePage() {
  const [open, setOpen] = useState("Month");
  const [isAdding, setIsAdding] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const toItem = (label: string) => ({ label, href: `#${label}`, isOpen: label === open });

  // Stands in for the link of a router.
  const [Link] = useState(() => ({ href, ...rest }: NavLinkProps) => (
    <a
      {...rest}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        setOpen(href.slice(1));
      }}
    />
  ));

  return (
    <AppFrame
      topBar={
        <TopBar
          title="Our home"
          titleMenu={(button) => (
            <Menu trigger={button} options={[{ label: "Our home", onSelect: () => {} }]} />
          )}
          items={WEB_PAGES.map(toItem)}
          Link={Link}
          actions={
            <>
              <Button icon="add" onClick={() => setIsAdding(true)}>
                Add expense
              </Button>
              <IconButton variant="neutral" icon="person" label="Profile" />
            </>
          }
        />
      }
      bottomBar={
        <BottomBar
          items={[
            ...PAGES.map(({ label, icon }) => ({ ...toItem(label), icon })),
            {
              label: "More",
              icon: "more_horiz",
              isOpen: MORE_PAGES.some(({ label }) => label === open),
              onClick: () => setIsMoreOpen(true),
            },
          ]}
          Link={Link}
          addLabel="Add expense"
          onAdd={() => setIsAdding(true)}
        />
      }
    >
      <main>
        {open === "Month" ? (
          <MonthPage />
        ) : (
          <div className="grid gap-6">
            <PageHeader title={open} onBack={() => setOpen("Month")} />
            <Expenses count={8} />
          </div>
        )}
      </main>
      <MoreSheet isOpen={isMoreOpen} onClose={() => setIsMoreOpen(false)} onChoose={setOpen} />
      <ExpenseForm isOpen={isAdding} onClose={() => setIsAdding(false)} />
    </AppFrame>
  );
}

// A page of its own, because the frame needs a whole window. The kitchen sink shows it in frames.
export function SamplePage() {
  const direction = useOuterLook();
  const isSignIn = window.location.search === "?sign-in";

  return (
    <DirectionProvider direction={direction}>
      <ToastProvider>{isSignIn ? <SignInPage /> : <FramePage />}</ToastProvider>
    </DirectionProvider>
  );
}
