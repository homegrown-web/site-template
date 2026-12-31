// SPDX-FileCopyrightText: 2026 Matthias Werner
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import type { TestContext } from "node:test";

export type Answers = {
  repository: string;
  site_name: string;
  copyright_holder: string;
  default_locale: string;
};

export const germanSite: Answers = {
  repository: "example/muster-site",
  site_name: "Erika Mustermann",
  copyright_holder: "Erika Mustermann",
  default_locale: "de",
};

export const englishSite: Answers = {
  repository: "example/mueller-site",
  site_name: 'Müller & "Friends"',
  copyright_holder: "Müller & Söhne",
  default_locale: "en",
};

export const reuse = process.env.REUSE ?? "pipx run --spec reuse==6.3.0 reuse";
const copier = process.env.COPIER ?? "pipx run --spec copier==9.19.3 copier";

const environment: NodeJS.ProcessEnv = {
  ...process.env,
  // Commits must not depend on the developer's Git settings (signing, hooks).
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.org",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.org",
};
// Inherited, it would make a `node --test` inside the site hide its failures.
delete environment.NODE_TEST_CONTEXT;

/** Splits `command` at spaces; an argument with spaces goes into `args`. */
export function tryRun(cwd: string, command: string, ...args: string[]) {
  const [program = "", ...words] = command.split(" ");
  const { status, stdout, stderr, error } = spawnSync(program, [...words, ...args], {
    cwd,
    env: environment,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
  return { status, stdout, output: error?.message ?? stdout + stderr };
}

export function run(cwd: string, command: string, ...args: string[]): string {
  const { status, stdout, output } = tryRun(cwd, command, ...args);
  assert.equal(status, 0, `${[command, ...args].join(" ")}\n${output}`);
  return stdout;
}

function temporaryFolder(t: TestContext): string {
  const folder = mkdtempSync(join(tmpdir(), "site-template-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  return folder;
}

export function commitAll(repository: string, tag?: string): void {
  run(repository, "git add --all");
  run(repository, "git commit --quiet --message test");
  if (tag) run(repository, `git tag ${tag}`);
}

/** Copy of this repository's working tree, committed and tagged `v0.0.1`. */
export function taggedTemplate(t: TestContext): string {
  const template = temporaryFolder(t);
  cpSync(join(import.meta.dirname, "../.."), template, {
    recursive: true,
    filter: (source) => ![".git", "node_modules"].includes(basename(source)),
  });
  run(template, "git init --quiet");
  commitAll(template, "v0.0.1");
  return template;
}

export function tryGenerate(t: TestContext, answers: Answers, template = taggedTemplate(t)) {
  const site = join(temporaryFolder(t), "site");
  const data = Object.entries(answers).flatMap(([question, answer]) => [
    "--data",
    `${question}=${answer}`,
  ]);
  const result = tryRun(template, copier, "copy", "--defaults", ...data, template, site);
  return { ...result, site };
}

/** Folder of a freshly generated site. */
export function generate(t: TestContext, answers: Answers, template?: string): string {
  const { status, output, site } = tryGenerate(t, answers, template);
  assert.equal(status, 0, output);
  assert.ok(
    existsSync(join(site, ".copier-answers.yml")),
    "Copier generated no site: .copier-answers.yml is missing",
  );
  return site;
}

export function update(site: string): void {
  run(site, copier, "update", "--defaults");
}
