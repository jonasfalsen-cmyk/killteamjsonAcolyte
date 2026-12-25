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

/** Shared followers are universal; Ordo followers must list the selected Ordo. */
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

/** Every operative contributes its own DV to the retinue total. */
export function getRetinueDV(operatives = []) {
  return operatives.reduce((total, operative) => {
    if (!Number.isFinite(operative?.dv) || operative.dv < 0) {
      throw new TypeError("Every operative must have a non-negative numeric dv value.");
    }
    return total + operative.dv;
  }, 0);
}

/** Starting EP equals the retinue's combined DV, not the leader's individual DV. */
export function getStartingEP(retinueDV) {
  if (!Number.isFinite(retinueDV) || retinueDV < 0) {
    throw new TypeError("Retinue DV must be a non-negative number.");
  }
  return retinueDV;
}

/** A starting retinue has a combined DV allowance of 5 by default. */
export function getStartingRetinueDV(campaign = {}) {
  return campaign.startingRetinueDV ?? DEFAULTS.startingRetinueDV;
}

/**
 * Validate the known framework constraints without inventing missing costs.
 * The leader is an operative and is included in the total DV.
 * Roster follower entries use { followerId, count }.
 */
export function validateStartingRetinue({ leader, followers = [], campaign = {}, data = {} }) {
  const errors = [];
  if (!leader) errors.push("A leader must be selected.");
  if (leader && (!Number.isFinite(leader.dv) || leader.dv < 0)) {
    errors.push("The selected leader is missing a valid non-negative DV value.");
  }

  const selectedOrdo = leader?.ordo;
  const byId = new Map((data.followers ?? []).map((follower) => [follower.id, follower]));
  let followerDV = 0;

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
    followerDV += follower.dv * count;
  }

  const retinueDV = (Number.isFinite(leader?.dv) && leader.dv >= 0 ? leader.dv : 0) + followerDV;
  const startingDV = getStartingRetinueDV(campaign);
  if (retinueDV > startingDV) {
    errors.push(`Retinue DV (${retinueDV}) exceeds the starting retinue DV allowance (${startingDV}).`);
  }

  return {
    valid: errors.length === 0,
    errors,
    leaderDV: Number.isFinite(leader?.dv) ? leader.dv : null,
    followerDV,
    retinueDV,
    startingRetinueDV: startingDV,
    startingEP: errors.some((error) => error.includes("DV value")) ? null : getStartingEP(retinueDV),
  };
}
