import { newExpenseSchema, periodSchema } from "@squirrel/schemas";
import { Hono } from "hono";
import type { HouseholdEnv } from "../../shared/household-check";
import { readBody } from "../../shared/read-body";
import { readQuery } from "../../shared/read-query";
import { addExpense, getExpenses } from "./expenses.service";

export const expenseRoutes = new Hono<HouseholdEnv>()
  .get("/", readQuery(periodSchema), async (context) => {
    const { db, householdId } = context.var;
    return context.json(await getExpenses(db, householdId, context.req.valid("query")));
  })
  .post("/", readBody(newExpenseSchema), async (context) => {
    const { db, householdId, memberId } = context.var;
    const saved = await addExpense(db, householdId, memberId, context.req.valid("json"));
    return context.json(saved, 201);
  });
