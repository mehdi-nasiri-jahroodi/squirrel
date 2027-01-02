import type { Me } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import {
  AppFrame,
  BottomBar,
  Button,
  IconButton,
  Menu,
  type NavItem,
  type NavLinkProps,
  TopBar,
} from "@squirrel/ui";
import { Link, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { HomeSwitcher } from "../../shared/home-switcher";
import { useSignOutAction } from "../../shared/use-sign-out-action";
import { MoreSheet } from "./more-sheet";

type Home = Me["households"][number];

const RouterLink = ({ href, ...rest }: NavLinkProps) => <Link to={href} {...rest} />;

function useAddresses(householdId: string) {
  const router = useRouter();
  const params = { householdId };
  return {
    expenses: router.buildLocation({ to: "/homes/$householdId/expenses", params }).pathname,
    people: router.buildLocation({ to: "/homes/$householdId/people", params }).pathname,
  };
}

type BarProps = { home: Home; expenses: NavItem; onAddExpense: () => void };

function WebBar({ home, expenses, onAddExpense }: BarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { signOut, isPending } = useSignOutAction();

  return (
    <TopBar
      title={home.name}
      titleMenu={(button) => <HomeSwitcher openHomeId={home.id} trigger={button} />}
      items={[expenses]}
      Link={RouterLink}
      actions={
        <>
          <Button icon="add" onClick={onAddExpense}>
            {t("expense_form.add.action")}
          </Button>
          <Menu
            trigger={
              <IconButton
                variant="neutral"
                icon="person"
                label={t("navigation.profile.label")}
                isLoading={isPending}
              />
            }
            options={[
              {
                label: t("navigation.people.action"),
                icon: "group",
                onSelect: () =>
                  void navigate({
                    to: "/homes/$householdId/people",
                    params: { householdId: home.id },
                  }),
              },
              { label: t("common.sign_out.action"), icon: "logout", onSelect: signOut },
            ]}
          />
        </>
      }
    />
  );
}

function PhoneBar({
  home,
  expenses,
  isPeopleOpen,
  onAddExpense,
}: BarProps & { isPeopleOpen: boolean }) {
  const { t } = useTranslation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  return (
    <>
      <BottomBar
        items={[
          { ...expenses, icon: "receipt_long" },
          {
            label: t("navigation.more.action"),
            icon: "more_horiz",
            isOpen: isPeopleOpen,
            onClick: () => setIsMoreOpen(true),
          },
        ]}
        Link={RouterLink}
        addLabel={t("expense_form.add.action")}
        onAdd={onAddExpense}
      />
      <MoreSheet
        home={home}
        isPeopleOpen={isPeopleOpen}
        isOpen={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
      />
    </>
  );
}

type HomeFrameProps = { home: Home; onAddExpense: () => void; children: ReactNode };

// Around every page of a home.
export function HomeFrame({ home, onAddExpense, children }: HomeFrameProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const addresses = useAddresses(home.id);
  const expenses = {
    label: t("navigation.expenses.action"),
    href: addresses.expenses,
    isOpen: pathname === addresses.expenses,
  };

  return (
    <AppFrame
      topBar={<WebBar home={home} expenses={expenses} onAddExpense={onAddExpense} />}
      bottomBar={
        // With a key, because a new page takes an open "More" with it.
        <PhoneBar
          key={pathname}
          home={home}
          expenses={expenses}
          onAddExpense={onAddExpense}
          isPeopleOpen={pathname === addresses.people}
        />
      }
    >
      {children}
    </AppFrame>
  );
}
