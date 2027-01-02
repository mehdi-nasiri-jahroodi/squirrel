import { expect, test } from "bun:test";
import { chooseInProfile, homePage } from "./home-page.ts";
import { createHome, heading, inviteSam, readPath, register } from "./joining-steps.ts";
import { openApp, openSecondBrowser } from "./open-app.ts";
import { button, field, PASSWORD } from "./sign-in-page.ts";

// An invite from start to end, with two browsers and the real API. The whole file may send 10
// requests a minute to /api/auth and /api/invites together.
const getPage = openApp();

test("someone without an account joins, gets no extra home, and finds it again with the old link", async () => {
  const owner = getPage();
  await owner.goto("/register");
  await register(owner, "alex@example.com");
  await createHome(owner, "Oak Street");
  const link = await inviteSam(owner);

  const sam = await openSecondBrowser(owner);
  await sam.goto(link);
  await heading(sam, "Alex invited you to Oak Street").waitFor();
  await sam.getByText("You join as Sam.").waitFor();
  await button(sam, "Create an account with email").click();
  await register(sam, "sam@example.com");

  await button(sam, "Join Oak Street").click();
  await homePage(sam, "Oak Street").waitFor();
  expect(await readPath(sam)).toBe((await readPath(owner)).replace("/people", "/expenses"));
  await button(sam, "Oak Street").click();
  await sam.getByText("Editor, 2 people").waitFor();
  expect(await sam.getByRole("dialog").getByRole("listitem").count()).toBe(2);
  await sam.keyboard.press("Escape");
  // Nothing waits any more.
  await sam.goto("/");
  await homePage(sam, "Oak Street").waitFor();

  await owner.reload();
  await owner.getByRole("listitem").filter({ hasText: "Sam" }).getByText("Editor").waitFor();

  await chooseInProfile(sam, "Sign out");
  await button(sam, "Sign in").waitFor();
  await sam.goto(link);
  await heading(sam, "This invite has ended").waitFor();
  await sam.getByText("If you have joined already, sign in.").waitFor();
  await button(sam, "Go to sign in").click();
  await field(sam, "Email").fill("sam@example.com");
  await field(sam, "Password").fill(PASSWORD);
  await button(sam, "Sign in").click();
  await homePage(sam, "Oak Street").waitFor();
}, 60_000);
