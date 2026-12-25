/**
 * Acolyte rules helpers.
 *
 * Pure functions: no UI or persistence assumptions.
 * Unknown/unfinished game values remain data, never inferred here.
 */

export const DEFAULTS = Object.freeze({
  startingRetinueDV: 5,
  standardFollowerWPLimit: 3,
});

/** Return true when a rule condition matches the selected retinue context. */
export function matchesCondition(condition, context = {}) {
  if (!condition) return true;
  if (condition.all && !condition.all.every((item) => matchesCondition(item, context))) return false;
  if (condition.any && !condition.any.some((item) => matchesCondition(item, context))) return false;
  if (condition.not && matchesCondition(condition.not, context)) return false;

  for (const [key, expected] of Object.entries(condition)) {
    if (["all", "any", "not"].includes(key)) continue;
    const actual = key.split(".").reduce((value, part) => value?.[part], context);
    if (Array.isArray(expected)) {
      if (!expected.includes(actual)) return false;
    } else if (actual !== expected) {
      return false;
    }
  }
  return true;
}

/** Rules are visible only when their optional conditions match. */
export function getApplicableRules(rules = [], context = {}) {
  return rules.filter((rule) => matchesCondition(rule.when, context));
}

/**
 * Shared followers are universally available. Ordo-restricted followers must
 * explicitly include the selected Ordo. Missing restriction data is treated
 * as shared only when availability is "shared".
 */
export function isFollowerAvailable(follower, selectedOrdo) {
  if (follower.availability === "shared") return true;
  if (follower.availability === "ordo") {
    return Boolean(selectedOrdo && follower.ordos?.includes(selectedOrdo));
  }
  return false;
}

export function getAvailableFollowers(followers = [], selectedOrdo) {
  return followers.filter((follower) => isFollowerAvailable(follower, selectedOrdo));
}

export function getFollowerWPLimit(follower) {
  return follower.wpLimit ?? DEFAULTS.standardFollowerWPLimit;
}

/** Starting EP is equal to the selected leader's DV value. */
export function getStartingEP(leader) {
  if (!Number.isFinite(leader?.dv) || leader.dv < 0) {
    throw new TypeError("Leader must have a non-negative numeric dv value.");
  }
  return leader.dv;
}

/** A new retinue starts at DV 5 unless a campaign explicitly overrides it. */
export function getStartingRetinueDV(campaign = {}) {
  return campaign.startingRetinueDV ?? DEFAULTS.startingRetinueDV;
}

/**
 * Validate the known framework constraints without inventing missing costs.
 * The caller may pass a roster with follower entries { followerId, count }.
 */
export function validateStartingRetinue({ leader, followers = [], campaign = {}, data = {} }) {
  const errors = [];
  if (!leader) errors.push("A leader must be selected.");
  if (leader && !Number.isFinite(leader.dv)) errors.push("The selected leader is missing a numeric DV value.");

  const selectedOrdo = leader?.ordo;
  const byId = new Map((data.followers ?? []).map((follower) => [follower.id, follower]));
  let totalDV = 0;

  for (const entry of followers) {
    const follower = byId.get(entry.followerId);
    if (!follower) {
      errors.push(`Unknown follower: ${entry.followerId}.`);
      continue;
    }
    const count = entry.count ?? 1;
    if (!Number.isInteger(count) || count < 1) {
      errors.push(`Invalid count for ${follower.name}.`);
      continue;
    }
    if (!Number.isFinite(follower.dv) || follower.dv < 0) {
      errors.push(`${follower.name} is missing a valid non-negative DV value.`);
      continue;
    }
    if (!isFollowerAvailable(follower, selectedOrdo)) {
      errors.push(`${follower.name} is not available to the selected Ordo.`);
    }
    totalDV += follower.dv * count;
  }

  const startingDV = getStartingRetinueDV(campaign);
  if (totalDV > startingDV) {
    errors.push(`Follower DV (${totalDV}) exceeds the starting retinue DV allowance (${startingDV}).`);
  }

  return {
    valid: errors.length === 0,
    errors,
    followerDV: totalDV,
    startingRetinueDV: startingDV,
    startingEP: leader && Number.isFinite(leader.dv) ? getStartingEP(leader) : null,
  };
}
