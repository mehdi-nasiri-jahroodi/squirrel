import { expect, test } from "bun:test";
import en from "../locales/en.json";

// The format is in docs/coding-standards.md, section "Text keys".
const ELEMENTS = ["title", "text", "label", "help", "action", "error"];
// Here the second part is a code, so there is no third one.
const CODE_LISTS = ["category", "error", "form", "member_type"];
// i18next adds one of these for texts with a number, such as text_one and text_other.
const PLURAL = /_(zero|one|two|few|many|other)$/;

const readKeys = (texts: object, start: string[] = []): string[][] =>
  Object.entries(texts).flatMap(([name, content]) =>
    typeof content === "string" ? [[...start, name]] : readKeys(content, [...start, name]),
  );

function isCorrect(key: string[]) {
  if (!key.every((part) => /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/.test(part))) return false;
  const [page = "", , element = ""] = key;
  if (CODE_LISTS.includes(page)) return key.length === 2;
  return key.length === 3 && ELEMENTS.includes(element.replace(PLURAL, ""));
}

test("every text key is page.component.element", () => {
  const wrong = readKeys(en).filter((key) => !isCorrect(key));

  expect(wrong.map((key) => key.join("."))).toEqual([]);
});

test.each([
  { key: "sign_in.form.title", correct: true },
  { key: "home.members.text_one", correct: true },
  { key: "error.email_taken", correct: true },
  { key: "sign_in.headline", correct: false },
  { key: "sign_in.form.button", correct: false },
  { key: "signIn.form.title", correct: false },
  { key: "sign_in.form.email.label", correct: false },
  { key: "error.email_taken.text", correct: false },
])("$key is correct: $correct", ({ key, correct }) => {
  expect(isCorrect(key.split("."))).toBe(correct);
});
