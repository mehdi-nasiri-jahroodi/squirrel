import { type Me, useMe } from "@squirrel/api-client";
import { useTranslation } from "@squirrel/i18n";
import { Avatar, ListGroup, ListRow, PageHeader, SectionHeader } from "@squirrel/ui";
import { CATEGORY_ICONS } from "../../shared/category-icons";
import { Page } from "../../shared/page";
import { SignOutButton } from "../../shared/sign-out-button";

type Home = NonNullable<Me["household"]>;

function Members({ members }: Pick<Home, "members">) {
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

function Categories({ categories }: Pick<Home, "categories">) {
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

// Shows what was created. Phase 5 replaces it with the expenses.
export function HomePage() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  // For the moment between signing out and the sign-in page.
  if (!me?.household) return null;
  const { name, members, categories } = me.household;

  return (
    <Page title={name} width="wide">
      <PageHeader title={name} actions={<SignOutButton />} />
      <p className="text-text-muted">{t("home.soon.text")}</p>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
        <Members members={members} />
        <Categories categories={categories} />
      </div>
    </Page>
  );
}
