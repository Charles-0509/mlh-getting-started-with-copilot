import test from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { ActivityStore } from "../src/activities.ts";
import { createAppServer } from "../src/server.ts";

test("ActivityStore provides 9 clubs across Intellectual, Sports, and Arts categories", () => {
  const store = new ActivityStore();
  assert.equal(store.list().length, 9);
  assert.equal(store.list({ category: "Sports" }).length, 3);
  assert.equal(store.list({ category: "Arts" }).length, 2);
  assert.equal(store.list({ q: "debate" }).length, 1);
});

test("ActivityStore rejects duplicate signups and invalid domains", () => {
  const store = new ActivityStore();

  const badEmail = store.signup("chess-club", "hacker@example.com");
  assert.equal(badEmail.ok, false);
  assert.equal(badEmail.status, 400);

  const first = store.signup("chess-club", "alex@mergington.edu");
  assert.equal(first.ok, true);
  assert.equal(first.status, 200);

  const duplicate = store.signup("chess-club", "ALEX@mergington.edu");
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.status, 409);
});

test("ActivityStore enforces maximum capacity and supports unregistration", () => {
  const store = new ActivityStore([
    {
      slug: "robotics-lab",
      name: "Robotics Lab",
      category: "Intellectual",
      description: "Build autonomous rovers.",
      schedule: "Saturdays, 10:00 AM",
      maxParticipants: 1,
      participants: ["sam@mergington.edu"],
    },
  ]);

  const full = store.signup("robotics-lab", "taylor@mergington.edu");
  assert.equal(full.ok, false);
  assert.equal(full.status, 409);

  const removed = store.unregister("robotics-lab", "sam@mergington.edu");
  assert.equal(removed.ok, true);
  assert.equal(removed.activity?.spotsLeft, 1);

  const nowOpen = store.signup("robotics-lab", "taylor@mergington.edu");
  assert.equal(nowOpen.ok, true);
  assert.equal(nowOpen.activity?.spotsLeft, 0);
});

test("HTTP API handles listing, signup, duplicate rejection, and unregister", async () => {
  const server = createAppServer(new ActivityStore());
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const listRes = await fetch(`${baseUrl}/api/activities?category=Arts`);
    assert.equal(listRes.status, 200);
    const listData = (await listRes.json()) as {
      activities: Array<{ slug: string }>;
      stats: { totalActivities: number };
    };
    assert.equal(listData.activities.length, 2);
    assert.equal(listData.stats.totalActivities, 9);

    const signupRes = await fetch(`${baseUrl}/api/activities/art-studio/signup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "charles@mergington.edu" }),
    });
    assert.equal(signupRes.status, 200);

    const dupRes = await fetch(`${baseUrl}/api/activities/art-studio/signup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "charles@mergington.edu" }),
    });
    assert.equal(dupRes.status, 409);

    const delRes = await fetch(
      `${baseUrl}/api/activities/art-studio/signup?email=charles%40mergington.edu`,
      { method: "DELETE" },
    );
    assert.equal(delRes.status, 200);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
});
