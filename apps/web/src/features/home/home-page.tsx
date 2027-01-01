import { type Household, useHousehold } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Avatar, ListGroup, ListRow, PageHeader, SectionHeader } from "@squirrel/ui";
import { CATEGORY_ICONS } from "../../shared/category-icons";
import { LoadState } from "../../shared/load-state";
import { useOpenHome } from "../../shared/open-home";
import { Page } from "../../shared/page";
import { SignOutButton } from "../../shared/sign-out-button";
import { HomeSwitcher } from "./home-switcher";

function Members({ members }: Pick<Household, "members">) {
  const { t } = useTranslation();

  return (
    <section className="grid content-start gap-2">
      <SectionHeader title={t("home.members.title")} />
      <ListGroup>
        {members.map(({ id, displayName, type, role }) => (
          <ListRow
            key={id}
            leading={<Avatar name={displayName} />}
            title={displayName}
            help={role === "owner" ? t("home.owner.label") : t(`member_type.${type}`)}
          />
        ))}
      </ListGroup>
    </section>
  );
}

function Categories({ categories }: Pick<Household, "categories">) {
  const { t } = useTranslation();

  return (
    <section className="grid content-start gap-2">
      <SectionHeader title={t("home.categories.title")} />
      <ListGroup>
        {categories.map(({ id, defaultKey, name }) => (
          <ListRow
            key={id}
            icon={defaultKey ? CATEGORY_ICONS[defaultKey] : "category"}
            title={name ?? (defaultKey ? t(`category.${defaultKey}`) : "")}
          />
        ))}
      </ListGroup>
    </section>
  );
}

function HomeContent({ householdId }: { householdId: string }) {
  const { t } = useTranslation();
  const home = useHousehold(householdId);
  if (!home.data) return <LoadState errorText={t("home.page.error")} load={home} />;

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
      <Members members={home.data.members} />
      <Categories categories={home.data.categories} />
    </div>
  );
}

// Shows what was created. Phase 5 replaces it with the expenses.
export function HomePage() {
  const { t } = useTranslation();
  const home = useOpenHome();
  // For the moment between signing out and the sign-in page.
  if (!home) return null;

  return (
    <Page title={home.name} width="wide">
      <PageHeader
        title={home.name}
        titleMenu={(button) => <HomeSwitcher openHomeId={home.id} trigger={button} />}
        actions={<SignOutButton />}
      />
      <p className="text-text-muted">{t("home.soon.text")}</p>
      <HomeContent householdId={home.id} />
    </Page>
  );
}
