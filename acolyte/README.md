# Acolyte foundation

This folder contains the custom Acolyte layer alongside the upstream Kill Team JSON dataset. The existing compendium files are intentionally left untouched.

## Web builder

A first browser-based retinue builder is available at the repository root: [`index.html`](../index.html).

It currently supports:
- Retinue name, Ordo, campaign notes and leader details.
- A follower catalogue with shared or Ordo-specific availability, default DV and WP limit.
- Adding multiple follower operatives and setting their DV.
- Live Retinue DV and starting EP calculation.
- The starting 5 DV allowance check.
- Local save, JSON import/export and print layout.

The first version is deliberately a usable prototype rather than a finished rules database. The follower catalogue starts empty so that it does not invent campaign entries or custom values. Add entries through **Manage follower catalogue**, or import a roster JSON. Equipment is recorded as notes until the authoritative equipment list and costs are integrated.

To publish it with GitHub Pages, configure the repository's Pages source to deploy from branch `acolyte-foundation`, folder `/ (root)`. The page will then be available at the repository's GitHub Pages URL.

## Confirmed campaign baseline

- Starting retinue DV allowance: **5**, including the leader.
- Every operative, including the leader, has an individual DV (often 1).
- Retinue DV is the sum of the DV of all operatives in the retinue.
- Starting EP is equal to the retinue's combined DV.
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

The web prototype does not yet load the final custom follower, leader or equipment database, and it does not validate equipment costs or every conditional campaign rule. Those are the next integration steps. The upstream Kill Team compendium remains a reference dataset, not the authority for Acolyte's custom values.
