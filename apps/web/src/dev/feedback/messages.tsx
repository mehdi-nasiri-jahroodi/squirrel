import { Banner, Button, EmptyState, ErrorState, Skeleton, useToast } from "@squirrel/ui";
import { useState } from "react";

export function Toasts() {
  const showToast = useToast();
  const [undone, setUndone] = useState(0);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="tonal"
        onClick={() =>
          showToast({
            title: "€34.20 saved",
            text: "€180 left in Groceries this month",
            action: {
              label: "Undo",
              onClick: () => {
                setUndone((count) => count + 1);
                showToast({ title: "Expense removed" });
              },
            },
          })
        }
      >
        Message with undo
      </Button>
      <Button variant="tonal" onClick={() => showToast({ title: "Link copied" })}>
        Short message
      </Button>
      <output>Undone: {undone}</output>
    </div>
  );
}

export function Banners() {
  const [isShown, setIsShown] = useState(true);

  return (
    <div className="grid gap-3">
      <Banner icon="speed" title="Groceries: spending fast" text="70% used by day 16 of 31" />
      {isShown ? (
        <Banner
          icon="savings"
          title="Savings target"
          text="Choose an amount to keep each month."
          action={<Button>Set target</Button>}
          onClose={() => setIsShown(false)}
        />
      ) : (
        <div>
          <Button variant="text" onClick={() => setIsShown(true)}>
            Show the banner again
          </Button>
        </div>
      )}
    </div>
  );
}

export function EmptyStates() {
  return (
    <EmptyState
      icon="receipt_long"
      title="No expenses in January"
      text="Add the first one, and it appears here."
      action={<Button icon="add">Add the first expense</Button>}
    />
  );
}

export function ErrorStates() {
  const [isRetrying, setIsRetrying] = useState(false);

  return (
    <ErrorState
      text="The expenses could not be loaded. Check your connection."
      isRetrying={isRetrying}
      onRetry={() => {
        setIsRetrying(true);
        setTimeout(() => setIsRetrying(false), 2000);
      }}
    />
  );
}

export function Skeletons() {
  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <Skeleton />
      <Skeleton kind="card" />
    </div>
  );
}
