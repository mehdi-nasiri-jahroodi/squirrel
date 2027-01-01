import {
  expenseChangeSchema,
  expenseVersionQuerySchema,
  expenseVersionSchema,
  newExpenseSchema,
  periodSchema,
} from "@squirrel/schemas";
import { Hono } from "hono";
import type { HouseholdEnv } from "../../shared/household-check";
import { readBody } from "../../shared/read-body";
import { readQuery } from "../../shared/read-query";
import {
  addExpense,
  changeExpense,
  deleteExpense,
  getExpenses,
  restoreExpense,
} from "./expenses.service";

export const expenseRoutes = new Hono<HouseholdEnv>()
  .get("/", readQuery(periodSchema), async (context) => {
    const { db, householdId } = context.var;
    return context.json(await getExpenses(db, householdId, context.req.valid("query")));
  })
  .post("/", readBody(newExpenseSchema), async (context) => {
    const { db, householdId, memberId } = context.var;
    const saved = await addExpense(db, householdId, memberId, context.req.valid("json"));
    return context.json(saved, 201);
  })
  .put("/:expenseId", readBody(expenseChangeSchema), async (context) => {
    const { db, householdId } = context.var;
    const id = context.req.param("expenseId");
    return context.json(await changeExpense(db, householdId, id, context.req.valid("json")));
  })
  .delete("/:expenseId", readQuery(expenseVersionQuerySchema), async (context) => {
    const { db, householdId } = context.var;
    const seen = { id: context.req.param("expenseId"), ...context.req.valid("query") };
    return context.json(await deleteExpense(db, householdId, seen));
  })
  .post("/:expenseId/restore", readBody(expenseVersionSchema), async (context) => {
    const { db, householdId } = context.var;
    const seen = { id: context.req.param("expenseId"), ...context.req.valid("json") };
    return context.json(await restoreExpense(db, householdId, seen));
  });
