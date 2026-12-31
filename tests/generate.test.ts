// SPDX-FileCopyrightText: 2026 Matthias Werner
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, test } from "node:test";

import { englishSite, generate, germanSite, reuse, run, tryGenerate } from "./fixtures/site.ts";

const forbiddenName = /salonensemble|schwäbisch|schwaebisch/iu;
// Only `[[ … ]]` with an answer or a Copier variable is a leftover: TOML has
// `[[tables]]` and Bash `[[ "$x" == y ]]`.
const leftover =
  /\[\[[^\]]*(?<![\w${])(?:repository|site_name|copyright_holder|default_locale|_copier\w*)\b.*?\]\]|\[%.*?%\]/su;

function filesIn(folder: string): string[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

/** Text of the first `<name>` element, without tags and entities. */
function textOf(html: string, name: string): string {
  const content = new RegExp(`<${name}\\b[^>]*>(.*?)</${name}>`, "su").exec(html)?.[1];
  assert.ok(content !== undefined, `no <${name}> on the page`);
  return content
    .replace(/<[^>]*>/gu, "")
    .replace(/&(?:quot|#34|#x22);/giu, '"')
    .replace(/&(?:amp|#38|#x26);/giu, "&");
}

for (const [title, answers] of [
  ["German site with a plain name", germanSite],
  ["English site with an umlaut, & and quotation marks", englishSite],
] as const) {
  describe(title, () => {
    test("pnpm verify and pnpm build pass, the home page has locale and name (AC1)", (t) => {
      const site = generate(t, answers);

      run(site, "pnpm install --frozen-lockfile");
      run(site, "pnpm verify");
      run(site, "pnpm build");

      const html = readFileSync(join(site, "site/dist/index.html"), "utf8");
      const lang = /<html\b[^>]*\slang=["']?([^"'\s>]+)/iu.exec(html)?.[1];
      assert.equal(lang, answers.default_locale);
      for (const element of ["title", "h1"]) {
        const text = textOf(html, element);
        assert.ok(
          text.includes(answers.site_name),
          `<${element}> is "${text}", without the name ${answers.site_name}`,
        );
      }
    });

    test("reuse lint passes (AC1)", (t) => {
      run(generate(t, answers), reuse, "lint");
    });

    test("no generated file names the Ensemble or keeps a placeholder (AC2)", (t) => {
      const site = generate(t, answers);

      const offending = filesIn(site).flatMap((file) => {
        const path = relative(site, file);
        const text = `${path}\n${readFileSync(file, "utf8")}`;
        const found = forbiddenName.exec(text) ?? leftover.exec(text) ?? /\.jinja$/u.exec(path);
        return found ? [`${path}: ${found[0]}`] : [];
      });

      assert.deepEqual(offending, []);
    });
  });
}

for (const [question, answer] of [
  ["repository", "no-slash"],
  ["default_locale", "fr"],
] as const) {
  test(`${question} "${answer}" is refused and nothing is generated (AC1)`, (t) => {
    const { status, output, site } = tryGenerate(t, {
      ...germanSite,
      [question]: answer,
    });

    assert.notEqual(status, 0, `Copier accepted the answer\n${output}`);
    assert.match(output, new RegExp(question, "u"));
    assert.ok(!existsSync(site), "Copier left files behind");
  });
}
