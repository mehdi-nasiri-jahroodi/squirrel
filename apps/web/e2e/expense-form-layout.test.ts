import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "bun:test";
import {
  amount,
  answerSaving,
  form,
  inForm,
  openForm,
  openOak,
  PHONE,
} from "./expense-form-page.ts";
import { openApp } from "./open-app.ts";

// How the form for a new expense looks and fits, on phone and web.
const getPage = openApp();

test("date, paid by and for whom stand side by side in a wide window, and below each other on a phone", async () => {
  const page = await openOak(getPage());
  await openForm(page);
  const readPlaces = () =>
    Promise.all(
      ["Date", "Paid by", "For whom"].map(async (label) => {
        const box = await form(page).getByLabel(label).boundingBox();
        if (!box) throw new Error(`${label} is not visible`);
        return box;
      }),
    );
  const wide = await readPlaces();
  expect(new Set(wide.map(({ y }) => y)).size).toBe(1);
  // The outer corners are large, and those between the fields small.
  const corners = await form(page)
    .getByLabel("Date")
    .evaluate((node) => getComputedStyle(node).borderRadius);
  expect(corners).toBe("20px 6px 6px");

  await page.setViewportSize(PHONE);
  await inForm(page, "Change").click();
  const narrow = await readPlaces();
  expect(new Set(narrow.map(({ x }) => x)).size).toBe(1);
  expect(new Set(narrow.map(({ y }) => y)).size).toBe(3);
}, 30_000);

test.each(["light", "dark"] as const)(
  "only Save looks like the main action, and axe finds no mistake in the locked form in %s",
  async (colorScheme) => {
    await getPage().emulateMedia({ colorScheme });
    const page = await openOak(getPage());
    await answerSaving(page, [(route) => route.abort(), (route) => route.abort()]);
    await openForm(page);
    await amount(page).fill("5");
    await inForm(page, "Car").click();
    const readFill = (name: string) =>
      inForm(page, name).evaluate(
        (button) =>
          new Promise<string>((resolve) => {
            // After the change of color has ended.
            void Promise.all(button.getAnimations().map(({ finished }) => finished)).then(() =>
              resolve(getComputedStyle(button).backgroundColor),
            );
          }),
      );
    expect(await readFill("Car")).not.toBe(await readFill("Save"));
    expect(await readFill("Car")).not.toBe(await readFill("Groceries"));

    await inForm(page, "Save").click();
    await form(page).getByRole("alert").waitFor();
    const { violations } = await new AxeBuilder({ page }).include("[role=dialog]").analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
  },
  30_000,
);

test("in a wide window, a long name is cut before the arrow of its field", async () => {
  const page = await openOak(getPage(), {
    others: [{ id: "max", displayName: "Maximiliane von Oak Street", type: "adult" }],
  });
  await openForm(page);
  for (const label of ["Paid by", "For whom"]) {
    await form(page).getByLabel(label).click();
    await page.getByRole("option", { name: "Maximiliane" }).click();
  }
  await form(page).getByLabel("Date").click();
  await page.getByRole("button", { name: "Friday 15 January", exact: true }).click();
  for (const [label, isCut] of [
    ["Date", false],
    ["Paid by", true],
    ["For whom", true],
  ] as const) {
    const places = await form(page)
      .getByLabel(label)
      .evaluate((control) => {
        const text = control.querySelector("span");
        const arrow = [...(control.parentElement?.querySelectorAll("svg") ?? [])].at(-1);
        if (!text || !arrow) throw new Error("The field has no text or no arrow");
        return {
          textEnd: text.getBoundingClientRect().right,
          arrowStart: arrow.getBoundingClientRect().left,
          isCut: text.scrollWidth > text.clientWidth,
          ending: getComputedStyle(text).textOverflow,
        };
      });
    expect(places.textEnd).toBeLessThanOrEqual(places.arrowStart);
    expect(places).toMatchObject({ isCut, ending: "ellipsis" });
  }
}, 30_000);

// A real keyboard exists only on a real phone. This proves that the panel follows what is visible.
test("on a phone, Save stays above what covers the lower half of the screen", async () => {
  await getPage().setViewportSize(PHONE);
  const page = await openOak(getPage());
  await openForm(page);
  const readEnd = async () => {
    const box = await inForm(page, "Save").boundingBox();
    return box ? box.y + box.height : Number.NaN;
  };
  expect(await readEnd()).toBeGreaterThan(PHONE.height - 40);

  await page.evaluate(() => {
    const visible = window.visualViewport;
    if (!visible) throw new Error("This browser has no visual viewport");
    Object.defineProperty(visible, "height", { value: 400, configurable: true });
    visible.dispatchEvent(new Event("resize"));
  });
  expect(await readEnd()).toBeLessThanOrEqual(400);
  expect(await readEnd()).toBeGreaterThan(360);
}, 30_000);

test.each([
  { colorScheme: "light", direction: "ltr" },
  { colorScheme: "dark", direction: "ltr" },
  { colorScheme: "light", direction: "rtl" },
] as const)(
  "axe finds no mistake in the form in $colorScheme, $direction, and it fits",
  async ({ colorScheme, direction }) => {
    await getPage().emulateMedia({ colorScheme });
    const page = await openOak(getPage(), { recentUses: { subscriptions: 1 } });
    await page.evaluate((dir) => {
      document.documentElement.dir = dir;
    }, direction);
    const check = async (role = "dialog") => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
        page.viewportSize()?.width ?? 0,
      );
      const opened = new AxeBuilder({ page }).include(`[role=${role}]`);
      const { violations } = await opened.analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([]);
    };
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      await openForm(page);
      await check();
      if (width < 768) await inForm(page, "Change").click();
      await inForm(page, "Save").click();
      await form(page).getByText("This is needed.").first().waitFor();
      await check();
      await inForm(page, "More").click();
      await page.getByRole("dialog", { name: "Choose a category" }).waitFor();
      await check();
      await page.keyboard.press("Escape");
      await page.getByRole("dialog", { name: "Choose a category" }).waitFor({ state: "detached" });
      await inForm(page, "Close").click();
      await form(page).waitFor({ state: "detached" });
    }
  },
  30_000,
);
