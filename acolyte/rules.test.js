import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULTS,
  getApplicableRules,
  getAvailableFollowers,
  getFollowerWPLimit,
  getStartingEP,
  getStartingRetinueDV,
  validateStartingRetinue,
} from "./rules.js";

test("campaign defaults match the agreed baseline", () => {
  assert.equal(DEFAULTS.startingRetinueDV, 5);
  assert.equal(DEFAULTS.standardFollowerWPLimit, 3);
  assert.equal(getStartingRetinueDV(), 5);
});

test("starting EP equals leader DV", () => {
  assert.equal(getStartingEP({ id: "leader-a", dv: 4 }), 4);
  assert.throws(() => getStartingEP({ dv: null }), TypeError);
});

test("followers use WP 3 unless an individual limit overrides it", () => {
  assert.equal(getFollowerWPLimit({ id: "standard" }), 3);
  assert.equal(getFollowerWPLimit({ id: "exception", wpLimit: 5 }), 5);
});

test("shared followers are available to every Ordo; restricted followers are not", () => {
  const followers = [
    { id: "shared", availability: "shared" },
    { id: "hereticus", availability: "ordo", ordos: ["ordo-hereticus"] },
    { id: "xenos", availability: "ordo", ordos: ["ordo-xenos"] },
  ];
  assert.deepEqual(
    getAvailableFollowers(followers, "ordo-hereticus").map((item) => item.id),
    ["shared", "hereticus"],
  );
});

test("conditional rules filter out rules for other leader types and Ordos", () => {
  const rules = [
    { id: "always", name: "Universal" },
    { id: "parish", when: { "leader.type": "parish" } },
    { id: "hereticus", when: { selectedOrdo: "ordo-hereticus" } },
  ];
  const visible = getApplicableRules(rules, {
    leader: { type: "parish" },
    selectedOrdo: "ordo-hereticus",
  });
  assert.deepEqual(visible.map((rule) => rule.id), ["always", "parish", "hereticus"]);
});

test("starting retinue validation enforces follower DV allowance and Ordo availability", () => {
  const data = {
    followers: [
      { id: "shared-a", name: "Shared A", dv: 2, availability: "shared" },
      { id: "restricted", name: "Restricted", dv: 4, availability: "ordo", ordos: ["ordo-xenos"] },
    ],
  };
  const valid = validateStartingRetinue({
    leader: { id: "leader", dv: 3, ordo: "ordo-hereticus" },
    followers: [{ followerId: "shared-a", count: 2 }],
    data,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.followerDV, 4);
  assert.equal(valid.startingEP, 3);

  const invalid = validateStartingRetinue({
    leader: { id: "leader", dv: 3, ordo: "ordo-hereticus" },
    followers: [{ followerId: "restricted" }],
    data,
  });
  assert.equal(invalid.valid, false);
  assert.equal(invalid.errors.length, 1);
});
