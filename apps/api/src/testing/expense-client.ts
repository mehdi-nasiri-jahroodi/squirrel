import type { Expense, ExpenseChange, NewExpense } from "@squirrel/schemas";
import type { createHomeClient } from "./home-client";
import type { createSignInClient } from "./sign-in-client";

type SharedHome = Awaited<ReturnType<ReturnType<typeof createHomeClient>["createSharedHome"]>>;

// What the people of one home do with its expenses.
export async function createExpenseClient(
  client: ReturnType<typeof createSignInClient>,
  home: SharedHome,
) {
  // Safe assertion: this is what the route answers to someone in the home.
  const { categories } = (await (await client.get(home.path, home.owner)).json()) as {
    categories: { id: string; defaultKey: string }[];
  };
  function findCategoryId(key: string) {
    const found = categories.find(({ defaultKey }) => defaultKey === key);
    if (!found) throw new Error(`${key} is not in this home`);
    return found.id;
  }
  const alexId = (await home.findMember("Alex")).id;

  const build = (values: Partial<NewExpense> = {}): NewExpense => ({
    id: crypto.randomUUID(),
    date: "2027-01-15",
    amountMinor: 1250,
    currency: "EUR",
    categoryId: findCategoryId("groceries"),
    description: null,
    paidBy: alexId,
    forWhom: null,
    ...values,
  });
  const add = (body: object, cookie = home.owner) =>
    client.post(`${home.path}/expenses`, { cookie, body });
  const change = (id: string, body: ExpenseChange, cookie = home.owner) =>
    client.post(`${home.path}/expenses/${id}`, { method: "PUT", cookie, body });
  const remove = (id: string, version: number | string, cookie = home.owner) =>
    client.post(`${home.path}/expenses/${id}?version=${version}`, { method: "DELETE", cookie });
  const restore = (id: string, version: number, cookie = home.owner) =>
    client.post(`${home.path}/expenses/${id}/restore`, { cookie, body: { version } });
  const load = (start = "2027-01-01", end = "2027-01-31", cookie = home.owner) =>
    client.get(`${home.path}/expenses?start=${start}&end=${end}`, cookie);
  async function list(start?: string, end?: string, cookie?: string) {
    // Safe assertion: this is what the route answers to someone in the home.
    const { expenses } = (await (await load(start, end, cookie)).json()) as {
      expenses: Expense[];
    };
    return expenses;
  }

  return { ...home, alexId, findCategoryId, build, add, change, remove, restore, load, list };
}
