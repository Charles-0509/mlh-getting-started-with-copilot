import test from "node:test";
import assert from "node:assert/strict";
import { ActivityStore } from "../src/activities.ts";

test("lists starter activities", () => {
  const store = new ActivityStore();
  assert.equal(store.list().length, 3);
});

test("signs up a Mergington student", () => {
  const store = new ActivityStore();
  const res = store.signup("chess-club", "alex@mergington.edu");
  assert.equal(res.ok, true);
  assert.equal(res.activity?.participants.includes("alex@mergington.edu"), true);
});
