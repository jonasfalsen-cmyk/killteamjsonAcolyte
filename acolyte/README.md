# Acolyte foundation

This folder contains the first custom Acolyte layer alongside the upstream Kill Team JSON dataset. The existing compendium files are intentionally left untouched.

## Files

- `retinue.schema.json` describes the custom campaign data: Ordos, leaders, followers, equipment and conditional rules.
- `rules.js` contains pure JavaScript helpers for rule filtering, follower availability, starting resources and basic retinue validation.
- `rules.test.js` exercises the agreed baseline rules using Node's built-in test runner.

## Confirmed campaign baseline

- Starting retinue DV allowance: **5**.
- Every operative, including the leader, has an individual DV (often 1).
- Retinue DV is the sum of the DV of all operatives in the retinue.
- Starting retinue DV allowance: **5**, including the leader.
- Starting EP: **equal to the retinue's combined DV**.
- Standard follower WP limit: **3**.
- Individual followers may override the standard WP limit.
- Followers marked `availability: "shared"` are available to every Ordo.
- Followers marked `availability: "ordo"` must list the Ordos that can recruit them.
- Leader and Ordo rules are conditional; the UI should display only rules whose `when` conditions match the current selection.

## Data quality

Use `status: "confirmed"`, `"placeholder"` or `"needs-review"` to distinguish authoritative custom values from temporary reference data. Do not silently treat placeholder values as confirmed. Recruitment and equipment costs may be null until the custom values are supplied.

## Condition format

Conditions support nested `all`, `any` and `not` groups, plus exact context paths:

```json
{
  "all": [
    { "leader.type": "parish" },
    { "selectedOrdo": "ordo-hereticus" }
  ]
}
```

The condition is evaluated against the context object supplied by the application. Keep condition paths consistent across the data and UI.

## Run tests

With Node.js 18 or later:

```sh
node --test acolyte/rules.test.js
```

## Important scope note

This is a foundation, not a complete roster builder. It deliberately does not invent follower entries, final statistics, recruitment prices, equipment costs, or unresolved campaign rules. Those should be populated from the custom rules material. The upstream Kill Team compendium remains a reference dataset, not the authority for Acolyte's custom values.
