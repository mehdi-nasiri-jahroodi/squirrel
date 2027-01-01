import { expect, test } from "bun:test";
import { Hono } from "hono";
import { z } from "zod";
import { readBody } from "./read-body";

test("fields the schema does not know never reach the route", async () => {
  const app = new Hono().post("/", readBody(z.object({ name: z.string() })), (context) =>
    context.json(context.req.valid("json")),
  );

  const response = await app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Our home", householdId: "other-home" }),
  });

  expect(await response.json()).toEqual({ name: "Our home" });
});
