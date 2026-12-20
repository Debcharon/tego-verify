import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readPreferences, savePreference } from "../lib/preferences.ts";

function mockStorage(t: TestContext, blocked = false) {
  const entries = new Map<string, string>();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      get localStorage() {
        if (blocked) throw new Error("Storage denied");
        return { getItem: entries.get.bind(entries), setItem: entries.set.bind(entries) };
      },
    },
  });
  t.after(() => { Reflect.deleteProperty(globalThis, "window"); });
  return entries;
}

test("defaults follow the browser without saving inferred choices", t => {
  const entries = mockStorage(t);
  assert.deepEqual(readPreferences("zh-TW"), { locale: "zh", theme: null });
  assert.deepEqual(readPreferences("fr"), { locale: "en", theme: null });
  assert.equal(entries.size, 0);
});

test("explicit preferences persist independently", t => {
  const entries = mockStorage(t);
  savePreference("locale", "en");
  assert.deepEqual(readPreferences("zh-CN"), { locale: "en", theme: null });
  savePreference("theme", "light");
  assert.deepEqual(readPreferences("zh-CN"), { locale: "en", theme: "light" });
  entries.clear();
  savePreference("theme", "dark");
  assert.deepEqual(readPreferences("zh-CN"), { locale: "zh", theme: "dark" });
  assert.deepEqual(readPreferences("en-US"), { locale: "en", theme: "dark" });
});

test("ignores invalid stored values individually", t => {
  const entries = mockStorage(t);
  entries.set("tego.verify.theme", "unknown");
  entries.set("tego.verify.locale", "zh");
  assert.deepEqual(readPreferences("en"), { locale: "zh", theme: null });
  entries.set("tego.verify.locale", "unknown");
  entries.set("tego.verify.theme", "dark");
  assert.deepEqual(readPreferences("en"), { locale: "en", theme: "dark" });
});

test("WebViews blocking storage can still load and switch", t => {
  mockStorage(t, true);
  assert.deepEqual(readPreferences("zh-CN"), { locale: "zh", theme: null });
  assert.doesNotThrow(() => savePreference("theme", "light"));
});
