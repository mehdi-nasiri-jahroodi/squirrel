import { expect, test } from "bun:test";
import { homePage } from "./home-page.ts";
import { createHome, inviteSam, register } from "./joining-steps.ts";
import { openApp, openSecondBrowser } from "./open-app.ts";
import { button, field, PASSWORD } from "./sign-in-page.ts";

// A file of its own, because of the limit of requests a minute.
const getPage = openApp();

test("someone with a home changes the account, joins with a password, and keeps the own home", async () => {
  const owner = getPage();
  await owner.goto("/register");
  await register(owner, "alex@example.com");
  await createHome(owner, "Oak Street");
  const link = await inviteSam(owner);

  const sam = await openSecondBrowser(owner);
  await sam.goto("/register");
  await register(sam, "sam@example.com");
  await createHome(sam, "Beach house");

  await sam.goto(link);
  await sam.getByText("You keep your home, Beach house, and can switch between them.").waitFor();
  await sam.getByText("Signed in as Alex Example.").waitFor();
  await button(sam, "Use another account").click();
  await sam.getByRole("link", { name: "Sign in" }).click();
  await field(sam, "Email").fill("sam@example.com");
  await field(sam, "Password").fill(PASSWORD);
  await button(sam, "Sign in").click();

  await button(sam, "Join Oak Street").click();
  await homePage(sam, "Oak Street").waitFor();
  await button(sam, "Oak Street").click();
  const homes = sam.getByRole("dialog", { name: "Your homes" });
  expect(await homes.getByRole("listitem").allInnerTexts()).toEqual([
    "O\nOak Street\nEditor, 2 people",
    "B\nBeach house\nOwner, 1 person",
    "Create another home",
  ]);
  await homes.getByRole("button", { name: "Beach house" }).click();
  await homePage(sam, "Beach house").waitFor();

  // People use the old message to open the app.
  await sam.goto(link);
  await homePage(sam, "Oak Street").waitFor();
}, 60_000);
