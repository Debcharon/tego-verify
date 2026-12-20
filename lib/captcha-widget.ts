import type { Appearance, Theme } from "./preferences";
import type { CaptchaProvider } from "./config";

export type CaptchaConfig = { provider: CaptchaProvider; siteKey: string };
export type CaptchaCallbacks = {
  solved: (token: string) => void;
  expired: () => void;
  failed: () => void;
};
export type CaptchaOptions = {
  sitekey: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
  action?: string;
  theme: Theme;
  language?: "zh-cn" | "en";
  hl?: "zh-CN" | "en";
};
export type CaptchaAPI = {
  render: (container: HTMLElement, options: CaptchaOptions) => string | number;
  remove?: (widgetID: string | number) => void;
};

export function renderCaptcha(
  api: CaptchaAPI,
  container: HTMLElement,
  config: CaptchaConfig,
  { locale, theme }: Appearance,
  callbacks: CaptchaCallbacks,
) {
  const options: CaptchaOptions = {
    sitekey: config.siteKey,
    theme,
    callback: callbacks.solved,
    "expired-callback": callbacks.expired,
    "error-callback": callbacks.failed,
  };
  if (config.provider === "turnstile") {
    options.action = "tego_verify";
    options.language = locale === "zh" ? "zh-cn" : "en";
  } else if (config.provider === "hcaptcha") {
    options.hl = locale === "zh" ? "zh-CN" : "en";
  } else {
    throw new Error("unsupported CAPTCHA provider");
  }
  const widgetID = api.render(container, options);
  return {
    dispose: () => {
      if (typeof api.remove === "function") api.remove(widgetID);
      else container.replaceChildren();
    },
  };
}
