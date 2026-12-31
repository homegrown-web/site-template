// SPDX-FileCopyrightText: 2026 Matthias Werner
// SPDX-License-Identifier: MIT
//
// Compares template/scripts/allowed-licenses.json with the Blue Oak list it
// names. It runs here and not in the sites, because only the template can
// correct the file.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

interface Entry {
  id: string;
  basis: "blue-oak" | "reason";
  rating?: string;
}

const policy = JSON.parse(
  readFileSync(
    new URL("../template/scripts/allowed-licenses.json", import.meta.url),
    "utf8",
  ),
) as { blueOakListVersion: string; licenses: Entry[] };

let dir: string;
const ratings = new Map<string, string>();

before(() => {
  dir = mkdtempSync(join(tmpdir(), "blue-oak-"));
  const name = `@blueoak/list@${policy.blueOakListVersion}`;
  const [archive] = JSON.parse(
    execFileSync("npm", ["pack", name, "--json", "--pack-destination", dir], {
      encoding: "utf8",
    }),
  ) as [{ filename: string }];
  execFileSync("tar", ["-xzf", join(dir, archive.filename), "-C", dir]);
  const tiers = JSON.parse(
    readFileSync(join(dir, "package/index.json"), "utf8"),
  ) as {
    name: string;
    licenses: { id: string }[];
  }[];
  for (const tier of tiers)
    for (const { id } of tier.licenses) ratings.set(id, tier.name);
});

after(() => rmSync(dir, { recursive: true, force: true }));

test("every blue-oak entry has the rating the list gives it", () => {
  const entries = policy.licenses.filter(({ basis }) => basis === "blue-oak");
  assert.notEqual(entries.length, 0);
  assert.deepEqual(
    entries.map(({ id, rating }) => [id, rating]),
    entries.map(({ id }) => [id, ratings.get(id)]),
  );
});

test("a licence allowed for a reason is not rated by the list", () => {
  const entries = policy.licenses.filter(({ basis }) => basis === "reason");
  assert.deepEqual(
    entries.filter(({ id }) => ratings.has(id)),
    [],
  );
});
