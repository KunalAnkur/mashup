/**
 * Every language says everything English says.
 *
 *   node --test scripts/messages.test.mjs
 *
 * A missing key falls back to English on screen, so nobody notices it by looking. This does:
 * same keys, same {placeholders}, nothing empty, and every plural form the language needs
 * (the app picks those keys with Intl.PluralRules).
 */

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = path.resolve(import.meta.dirname, "..");
const folder = path.join(root, "i18n/messages");

/** Sentences a language says without a name English needs ("You both answered"). */
const REWORDED = new Set(["tr ourSpace.bell.qAnsweredToo", "tr ourSpace.memories.deleteBody"]);

const PLURAL_FORMS = ["zero", "one", "two", "few", "many", "other"];

const languages = readdirSync(folder).map((file) => path.basename(file, ".json"));
const read = (language) => JSON.parse(readFileSync(path.join(folder, `${language}.json`), "utf8"));

/** {a: {b: "text"}} → Map {"a.b" → "text"} */
function flatten(node, prefix = "", into = new Map()) {
  for (const [key, value] of Object.entries(node)) {
    if (value && typeof value === "object") flatten(value, `${prefix}${key}.`, into);
    else into.set(prefix + key, value);
  }
  return into;
}

const placeholders = (text) => [...new Set(text.match(/\{\w+\}/g))].sort();

const english = flatten(read("en"));

/** Parents of a plural set: English has exactly "one" and "other" under them. */
const pluralSets = [...english.keys()]
  .filter((key) => key.endsWith(".one") && english.has(key.replace(/one$/, "other")))
  .map((key) => key.slice(0, -".one".length));

const pluralSetOf = (key) => pluralSets.find((set) => PLURAL_FORMS.some((form) => key === `${set}.${form}`));

test("the message files are the languages the app offers", () => {
  const config = readFileSync(path.join(root, "i18n/config.ts"), "utf8");
  const offered = config.match(/export const locales = \[([^\]]*)\]/)[1].match(/\w+/g);
  assert.deepEqual([...languages].sort(), offered.sort());
});

for (const language of languages) {
  const messages = flatten(read(language));

  test(`${language}: same keys as English`, () => {
    const plain = (keys) => [...keys].filter((key) => !pluralSetOf(key)).sort();
    assert.deepEqual(plain(messages.keys()), plain(english.keys()));
  });

  test(`${language}: every plural form it needs, and no other`, () => {
    const needed = new Intl.PluralRules(language).resolvedOptions().pluralCategories;
    for (const set of pluralSets) {
      const present = PLURAL_FORMS.filter((form) => messages.has(`${set}.${form}`));
      assert.deepEqual(present, PLURAL_FORMS.filter((form) => needed.includes(form)), set);
    }
  });

  test(`${language}: no empty text, and the same {placeholders} as English`, () => {
    for (const [key, text] of messages) {
      assert.ok(typeof text === "string" && text.trim(), `${key} is empty`);

      const set = pluralSetOf(key);
      const expected = placeholders(english.get(set ? `${set}.other` : key) ?? "");
      const actual = placeholders(text);
      // "1 day" may be written without its number, as Arabic does for one and two.
      const reworded = set || REWORDED.has(`${language} ${key}`);
      const missing = reworded ? [] : expected.filter((name) => !actual.includes(name));
      const unknown = actual.filter((name) => !expected.includes(name));
      assert.deepEqual({ missing, unknown }, { missing: [], unknown: [] }, key);
    }
  });
}
