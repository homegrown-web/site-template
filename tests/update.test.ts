// SPDX-FileCopyrightText: 2026 Matthias Werner
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import {
  appendFileSync,
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { commitAll, generate, germanSite, run, taggedTemplate, update } from "./fixtures/site.ts";

const tokens = "site/src/styles/tokens.css";

test("copier update brings template changes and leaves the site's own files alone (AC3)", (t) => {
  const template = taggedTemplate(t);
  const site = generate(t, germanSite, template);
  const source = join(template, "template");

  appendFileSync(join(site, tokens), "/* changed by the site */\n");
  const manifest = JSON.parse(readFileSync(join(site, "package.json"), "utf8"));
  manifest.description = "Changed by the site";
  writeFileSync(join(site, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  run(site, "git init --quiet");
  commitAll(site);

  const [changed, removed] = readdirSync(join(source, "scripts"))
    .filter((name) => name.endsWith(".mjs"))
    .map((name) => `scripts/${name}`);
  assert.ok(changed && removed, "the template needs two scripts to change");
  const added = "scripts/added-by-the-template.mjs";
  appendFileSync(join(source, changed), "// changed by the template\n");
  rmSync(join(source, removed));
  writeFileSync(join(source, added), "// added by the template\n");
  appendFileSync(join(source, tokens), "/* changed by the template */\n");
  // The site's own file, too: without a change here, a merge would go unnoticed.
  const manifestSource = ["package.json", "package.json.jinja"]
    .map((name) => join(source, name))
    .find((path) => existsSync(path));
  assert.ok(manifestSource, "the template has no package.json");
  appendFileSync(manifestSource, "\n");
  commitAll(template, "v0.0.2");

  update(site);

  // Everything not listed is as the site committed it: its own files, and no
  // leftovers of a conflict.
  const touched = run(site, "git status --porcelain --no-renames --untracked-files=all")
    .split("\n")
    .filter(Boolean)
    .map((line) => line.slice(3));
  assert.deepEqual(touched.sort(), [".copier-answers.yml", added, changed, removed].sort());
  assert.ok(!existsSync(join(site, removed)), `${removed} is still there`);
  for (const script of [added, changed]) {
    assert.equal(
      readFileSync(join(site, script), "utf8"),
      readFileSync(join(source, script), "utf8"),
    );
  }
  assert.match(readFileSync(join(site, ".copier-answers.yml"), "utf8"), /^_commit: v0\.0\.2$/mu);
});
