import { expect, test } from "bun:test";
import { findStyleProblems } from "./style-rules";

test.each([
  // Left and right
  'className="pl-4"',
  'className="md:-ml-2"',
  'className="pr-px"',
  'className="mr-auto"',
  'className="scroll-ml-4"',
  'className="left-0"',
  'className="-right-[3px]"',
  'className="text-left"',
  'className="float-right"',
  'className="border-l"',
  'className="hover:border-r-2"',
  'className="border-l-brand"',
  'className="rounded-l-lg"',
  'className="rounded-tr-xl"',
  'className="rounded-l"',
  "style={{ marginLeft: 4 }}",
  "style={{ width: 4, left: 0 }}",
  'style={{ textAlign: "right" }}',
  "style={{ borderTopLeftRadius: 4 }}",
  "  margin-left: 4px;",
  "  left: 0;",
  "  text-align: left;",
  // Colors
  'className="text-[#ff0000]"',
  'className="bg-[#abc]"',
  'className="bg-[rgb(1,2,3)]"',
  'className="shadow-[0_1px_2px_rgba(0,0,0,.1)]"',
  'className="shadow-[0_1px_2px_#000]"',
  'className="bg-[red]"',
  'className="bg-white"',
  'className="text-red-500"',
  'fill="#fff"',
  'fill="white"',
  'const line = "1px solid #fff";',
  "  color: #ff0000;",
  "  color: red;",
  "  background: linear-gradient(#fff, #000);",
  "  color: oklch(0.7 0.1 178);",
  // Sizes and widths outside the list
  'className="text-[15px]"',
  'className="text-7xl"',
  'className="rounded-[18px]"',
  'className="rounded-s-[18px]"',
  'className="rounded-3xl"',
  'className="font-semibold"',
  'className="sm:grid-cols-2"',
  'className="max-xl:hidden"',
])("refuses %s", (line) => {
  expect(findStyleProblems(line)).not.toBeEmpty();
});

test.each([
  'className="ms-4 pe-2 -me-1 inset-s-0 text-start border-s border-e-2 rounded-s-lg"',
  'className="p-4 mx-auto w-72 h-40 grid-cols-2 md:grid-cols-3 lg:p-8 max-md:hidden"',
  'className="bg-brand text-text-muted border-surface text-on-brand fill-current"',
  'className="text-2xs text-6xl rounded-full rounded-2xl font-bold font-stretch-112%"',
  'className="shadow-[0_1px_2px_var(--color-track)] text-inherit bg-transparent"',
  '<a href="#add">',
  "<Link to={'#add'}>",
  '<path fill="url(#fade)" />',
  "<p>For details, see #100</p>",
  "// The color was #ff0000 and the class pl-4.",
  "const width = rect.left-1;",
  "const summary = { left: 1200, spent: 300 };",
  'const side = "left";',
  'const text = "right-to-left";',
  'const address = "https://example.com";',
  "const rows = { sm: 1, xl: 2 };",
])("accepts %s", (line) => {
  expect(findStyleProblems(line)).toEqual([]);
});

test("a problem below a comment of several lines has the right line number", () => {
  expect(findStyleProblems('/* one\ntwo */\nclassName="pl-4"')).toMatchObject([
    { line: 3, found: "pl-4" },
  ]);
});
