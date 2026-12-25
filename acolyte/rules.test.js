import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULTS,
  getApplicableRules,
  getAvailableFollowers,
  getFollowerWPLimit,
  getRetinueDV,
  getStartingEP,
  getStartingRetinueDV,
  validateStartingRetinue,
} from "./rules.js";

test("campaign defaults match the agreed baseline", () => {
  assert.equal(DEFAULTS.startingRetinueDV, 5);
  assert.equal(DEFAULTS.standardFollowerWPLimit, 3);
  assert.equal(getStartingRetinueDV(), 5);
});

test("every operative contributes DV to the retinue total", () => {
  assert.equal(getRetinueDV([{ dv: 1 }, { dv: 1 }, { dv: 2 }]), 4);
  assert.throws(() => getRetinueDV([{ dv: null }]), TypeError);
});

test("starting EP equals combined retinue DV", () => {
  assert.equal(getStartingEP(5), 5);
  assert.throws(() => getStartingEP(null), TypeError);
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

test("starting retinue validation includes leader DV and derives EP from total retinue DV", () => {
  const data = {
    followers: [
      { id: "shared-a", name: "Shared A", dv: 1, availability: "shared" },
      { id: "restricted", name: "Restricted", dv: 1, availability: "ordo", ordos: ["ordo-xenos"] },
    ],
  };
  const valid = validateStartingRetinue({
    leader: { id: "leader", dv: 1, ordo: "ordo-hereticus" },
    followers: [{ followerId: "shared-a", count: 4 }],
    data,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.leaderDV, 1);
  assert.equal(valid.followerDV, 4);
  assert.equal(valid.retinueDV, 5);
  assert.equal(valid.startingEP, 5);

  const overLimit = validateStartingRetinue({
    leader: { id: "leader", dv: 1, ordo: "ordo-hereticus" },
    followers: [{ followerId: "shared-a", count: 5 }],
    data,
  });
  assert.equal(overLimit.valid, false);
  assert.equal(overLimit.retinueDV, 6);

  const unavailable = validateStartingRetinue({
    leader: { id: "leader", dv: 1, ordo: "ordo-hereticus" },
    followers: [{ followerId: "restricted" }],
    data,
  });
  assert.equal(unavailable.valid, false);
  assert.match(unavailable.errors[0], /not available/);
});
