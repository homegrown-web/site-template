// SPDX-FileCopyrightText: 2026 Matthias Werner
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import { appendFileSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { commitAll, generate, germanSite, run, taggedTemplate, update } from "./fixtures/site.ts";

const siteOwned = [
  "site",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "REUSE.toml",
  "README.md",
  "SECURITY.md",
];

/** Paths that differ from the site's last commit after `copier update`. */
function touchedByUpdate(site: string): string[] {
  update(site);
  return run(site, "git status --porcelain --no-renames --untracked-files=all")
    .split("\n")
    .filter(Boolean)
    .map((line) => line.slice(3));
}

test("copier update neither changes a site-owned file nor brings back a deleted one (AC3)", (t) => {
  const template = taggedTemplate(t);
  const site = generate(t, germanSite, template);
  run(site, "git init --quiet");
  commitAll(site);

  // Fails if the site lacks one of them: it could not show a change.
  const files = run(site, "git ls-files --error-unmatch --", ...siteOwned)
    .split("\n")
    .filter(Boolean);
  for (const file of files) {
    const source = [file, `${file}.jinja`]
      .map((path) => join(template, "template", path))
      .find((path) => existsSync(path));
    assert.ok(source, `${file} has no source in the template`);
    appendFileSync(source, "\nchanged by the template\n");
  }
  commitAll(template, "v0.0.2");

  // The answers file holds the template's version: its change shows that the
  // update ran.
  assert.deepEqual(touchedByUpdate(site), [".copier-answers.yml"]);

  // The same update again, now without two files. It needs a run of its own:
  // Copier leaves out a deleted file even where the site does not own it.
  run(site, "git reset --quiet --hard");
  rmSync(join(site, "README.md"));
  rmSync(join(site, "site/src/styles/tokens.css"));
  commitAll(site);
  assert.deepEqual(touchedByUpdate(site), [".copier-answers.yml"]);
});
