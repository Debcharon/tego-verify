import test from "node:test";
import assert from "node:assert/strict";
import { renderCaptcha } from "../lib/captcha-widget.ts";
import type { CaptchaAPI } from "../lib/captcha-widget";

for (const provider of ["turnstile", "hcaptcha"] as const) {
  for (const locale of ["zh", "en"] as const) {
    for (const theme of ["dark", "light"] as const) {
      test(`${provider} renders ${locale} in ${theme} mode and cleans up`, () => {
        const calls: string[] = [];
        const container = {} as HTMLElement;
        const api: CaptchaAPI = {
          render(target, options) {
            assert.equal(target, container);
            assert.equal(options.sitekey, "public-key");
            assert.equal(options.theme, theme);
            if (provider === "turnstile") {
              assert.equal(options.action, "tego_verify");
              assert.equal(options.language, locale === "zh" ? "zh-cn" : "en");
              assert.equal(options.hl, undefined);
            } else {
              assert.equal(options.action, undefined);
              assert.equal(options.language, undefined);
              assert.equal(options.hl, locale === "zh" ? "zh-CN" : "en");
            }
            options.callback("valid-token");
            options["expired-callback"]();
            options["error-callback"]();
            return 7;
          },
          remove(id) { assert.equal(id, 7); calls.push("removed"); },
        };
        const widget = renderCaptcha(api, container, { provider, siteKey: "public-key" }, { theme, locale }, {
          solved: token => calls.push(token),
          expired: () => calls.push("expired"),
          failed: () => calls.push("failed"),
        });
        widget.dispose();
        assert.deepEqual(calls, ["valid-token", "expired", "failed", "removed"]);
      });
    }
  }
}

test("clears the container if the SDK has no remove method", () => {
  let cleared = false;
  const container = { replaceChildren() { cleared = true; } } as HTMLElement;
  renderCaptcha({ render: () => "id" }, container, { provider: "hcaptcha", siteKey: "test" },
    { locale: "en", theme: "light" }, { solved() {}, expired() {}, failed() {} }).dispose();
  assert.ok(cleared);
});
