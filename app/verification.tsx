"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Script from "next/script";
import { renderCaptcha } from "../lib/captcha-widget";
import type { CaptchaAPI, CaptchaConfig } from "../lib/captcha-widget";
import { readPreferences, savePreference } from "../lib/preferences";
import type { Appearance, Locale, Theme } from "../lib/preferences";
import Flight from "./flight";
import Toolbar from "./toolbar";

type TelegramWebApp = {
  colorScheme: string;
  ready: () => void;
  expand: () => void;
  sendData: (data: string) => void;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
    turnstile?: CaptchaAPI;
    hcaptcha?: CaptchaAPI;
    tegoHCaptchaReady?: () => void;
  }
}

const messages = {
  en: {
    title: "Verify to continue",
    description: "Complete the security check to send a private message through tego.",
    submit: "Continue",
    reload: "Try again",
    submitted: "Request sent",
    invalidTitle: "Start in Telegram",
    expiredTitle: "Link expired",
    unavailableTitle: "Couldn’t load the check",
    copy: "Copy /start",
    copied: "Copied",
    manual: "Select and copy /start to use it in Telegram.",
    privacy: "Private message verification",
    secured: (provider: string) => <>Protected by <strong>{provider}</strong></>,
    loading: "Loading security check…",
    solved: "Check complete",
    sending: "Checking your response…",
    done: "Return to Telegram. Once the bot confirms verification, send your message again.",
    invalid: "Send /start to the tego bot in Telegram, then tap the verification button in the chat.",
    failed: "The check didn’t go through. Please try again.",
    expired: "Send /start in the original Telegram chat to get a new verification link.",
    unavailable: "Check your connection and try loading the verification again.",
    network: "Connection lost. Complete the check again to retry.",
  },
  zh: {
    title: "私聊验证",
    description: "完成验证后，即可通过 tego 发送私信。",
    submit: "验证并继续",
    reload: "重新加载",
    submitted: "验证已提交",
    invalidTitle: "从 Telegram 打开",
    expiredTitle: "验证链接已过期",
    unavailableTitle: "暂时无法加载验证",
    copy: "复制 /start",
    copied: "已复制",
    manual: "请手动复制 /start，然后在 Telegram 中发送。",
    privacy: "私聊消息验证",
    secured: (provider: string) => <>由 <strong>{provider}</strong> 提供保护</>,
    loading: "正在加载安全验证…",
    solved: "已完成安全验证",
    sending: "正在核验…",
    done: "请返回 Telegram，等机器人确认验证成功后，再次发送原消息。",
    invalid: "向 tego 机器人发送 /start，再点击它回复的验证按钮。",
    failed: "验证未通过，请重新完成验证。",
    expired: "在 Telegram 原聊天中发送 /start，获取新的验证链接。",
    unavailable: "请检查网络连接，然后重新加载验证。",
    network: "连接中断，请重新完成验证后再试。",
  },
};

const providerNames: Record<CaptchaConfig["provider"], string> = {
  turnstile: "Cloudflare Turnstile",
  hcaptcha: "hCaptcha",
};

type Answer = Appearance & { token: string };
type Phase = "loading" | "ready" | "solved" | "sending" | "done" | "invalid" |
  "failed" | "expired" | "unavailable" | "network";

export default function Verification() {
  const [locale, setLocale] = useState<Locale>("en");
  const [preferredTheme, setPreferredTheme] = useState<Theme | null>(null);
  const [clientTheme, setClientTheme] = useState<Theme>("dark");
  const theme = preferredTheme ?? clientTheme;
  const [scriptReady, setScriptReady] = useState(false);
  const [phase, setPhase] = useState<Phase>("loading");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [sdk, setSdk] = useState<{ api: CaptchaAPI; config: CaptchaConfig } | null>(null);
  const [provider, setProvider] = useState<CaptchaConfig["provider"] | null>(null);
  const [challenge, setChallenge] = useState("");
  const [clipboard, setClipboard] = useState<"idle" | "copied" | "manual">("idle");
  const widgetRef = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const telegramRef = useRef<TelegramWebApp | null>(null);
  // Ignore late CAPTCHA callbacks while sending and after a terminal result.
  const locked = useRef(false);
  const copy = messages[locale];

  function changeLocale(next: Locale) {
    setLocale(next);
    savePreference("locale", next);
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setPreferredTheme(next);
    savePreference("theme", next);
  }

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText("/start");
      setClipboard("copied");
    } catch {
      setClipboard("manual");
    }
  }

  useLayoutEffect(() => {
    const saved = readPreferences(navigator.language);
    setLocale(saved.locale);
    setPreferredTheme(saved.theme);
    setClientTheme(matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    const ticket = new URLSearchParams(window.location.search).get("challenge");
    if (ticket && ticket.length <= 256) {
      setChallenge(ticket);
    } else {
      setPhase("invalid");
    }
  }, []);

  useLayoutEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
    document.documentElement.dataset.theme = theme;
  }, [locale, theme]);

  useEffect(() => {
    if (phase !== "loading") return;
    const timeout = window.setTimeout(() => setPhase("unavailable"), 15000);
    return () => window.clearTimeout(timeout);
  }, [phase]);

  useEffect(() => {
    if (!scriptReady) return;
    let cancelled = false;
    let providerScript: HTMLScriptElement | undefined;
    const telegram = window.Telegram?.WebApp;
    if (!telegram) {
      setPhase("invalid");
      return;
    }
    telegramRef.current = telegram;
    setClientTheme(telegram.colorScheme === "dark" ? "dark" : "light");
    telegram.ready();
    telegram.expand();
    setPhase("loading");

    async function begin() {
      try {
        const response = await fetch("/api/config", { cache: "no-store" });
        if (!response.ok) throw new Error("configuration unavailable");
        const config = await response.json() as CaptchaConfig;
        if (!config.siteKey || !["turnstile", "hcaptcha"].includes(config.provider)) {
          throw new Error("unsupported provider");
        }
        if (cancelled) return;
        setProvider(config.provider);

        const ready = (api: CaptchaAPI | undefined) => {
          if (cancelled) return;
          if (api) setSdk({ api, config });
          else setPhase("unavailable");
        };
        const existing = window[config.provider];
        if (existing) return ready(existing);

        providerScript = document.createElement("script");
        providerScript.async = true;
        providerScript.onerror = () => {
          if (!cancelled) setPhase("unavailable");
        };
        if (config.provider === "turnstile") {
          providerScript.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
          providerScript.onload = () => ready(window.turnstile);
        } else {
          window.tegoHCaptchaReady = () => {
            ready(window.hcaptcha);
            delete window.tegoHCaptchaReady;
          };
          providerScript.src = "https://js.hcaptcha.com/1/api.js?onload=tegoHCaptchaReady&render=explicit&recaptchacompat=off";
        }
        document.head.append(providerScript);
      } catch {
        if (!cancelled) setPhase("unavailable");
      }
    }

    begin();
    return () => {
      cancelled = true;
      providerScript?.remove();
      delete window.tegoHCaptchaReady;
    };
  }, [scriptReady]);

  // The SDK loads once. While an answer is valid, keep its original widget
  // alive for expiry callbacks and localize the completed state ourselves.
  const widgetLocale = answer?.locale ?? locale;
  const widgetTheme = answer?.theme ?? theme;
  const showReceipt = answer && (widgetLocale !== locale || widgetTheme !== theme);
  const active = phase !== "done" && phase !== "invalid" && phase !== "expired" && phase !== "unavailable";

  useLayoutEffect(() => {
    if (!sdk || !widgetRef.current || !active) return;
    locked.current = false;
    let disposed = false;
    const update = (next: "solved" | "ready" | "failed", token?: string) => {
      if (disposed || locked.current) return;
      setAnswer(token ? { token, locale: widgetLocale, theme: widgetTheme } : null);
      setPhase(next);
    };
    try {
      setPhase(current => current === "loading" ? "ready" : current);
      const widget = renderCaptcha(sdk.api, widgetRef.current, sdk.config,
        { locale: widgetLocale, theme: widgetTheme }, {
          solved: token => update("solved", token),
          expired: () => update("ready"),
          failed: () => update("failed"),
        });
      return () => {
        disposed = true;
        widget.dispose();
      };
    } catch {
      disposed = true;
      setPhase("unavailable");
    }
  }, [sdk, active, widgetLocale, widgetTheme, attempt]);

  async function submit() {
    if (!answer || !telegramRef.current || locked.current) return;
    locked.current = true;
    setPhase("sending");
    let failureCode = "network";
    try {
      const response = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challenge, token: answer.token }),
      });
      const result = await response.json() as { proof?: string; code?: string };
      if (!response.ok || !result.proof) {
        failureCode = response.status === 503 ? "provider_unavailable" : result.code || "captcha_rejected";
        throw new Error("verification rejected");
      }
      setAnswer(null);
      telegramRef.current.sendData(result.proof);
      setPhase("done");
    } catch {
      setAnswer(null);
      setPhase(failureCode === "invalid_ticket" ? "expired"
        : failureCode === "provider_unavailable" ? "unavailable"
        : failureCode === "network" ? "network" : "failed");
      if (failureCode !== "invalid_ticket" && failureCode !== "provider_unavailable") {
        setAttempt(n => n + 1);
      }
    }
  }

  const done = phase === "done";
  const start = phase === "invalid" || phase === "expired";
  const reload = phase === "unavailable";
  const error = (phase === "failed" || phase === "network") && !reload;

  const title = done ? copy.submitted : reload ? copy.unavailableTitle
    : phase === "invalid" ? copy.invalidTitle : phase === "expired" ? copy.expiredTitle : copy.title;
  const description = done ? copy.done : reload ? copy.unavailable : start ? copy[phase] : copy.description;

  return (
    <div className="verify-page">
      {challenge && (
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="afterInteractive"
          onReady={() => setScriptReady(true)}
          onError={() => setPhase("unavailable")}
        />
      )}
      <Toolbar locale={locale} onLocale={changeLocale} onToggleTheme={toggleTheme} />
      <main>
        <section className="card" aria-labelledby="title">
          <Flight />
          <div className="content">
            <div role="status" aria-live="polite" aria-atomic="true">
              <h1 id="title">{title}</h1>
              <p className="description">{description}</p>
            </div>
            <div className="widget-frame" hidden={!active}>
              {phase === "loading" && (
                <div className="loading" role="status"><span className="spinner" />{copy.loading}</div>
              )}
              <div key={widgetLocale + widgetTheme + attempt} className="widget" ref={widgetRef}
                hidden={!!showReceipt} aria-label="CAPTCHA" />
              {showReceipt && (
                <div className="receipt" role="status">
                  <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10" /></svg>
                  {copy.solved}
                </div>
              )}
            </div>
            {error && <p className="error" role="alert">{copy[phase]}</p>}
            {active && (
              <button className="submit" type="button" onClick={submit}
                disabled={!answer || phase !== "solved"} aria-busy={phase === "sending"}>
                {phase === "sending" ? <><span className="spinner" />{copy.sending}</> : (
                  <>{copy.submit}<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-6-6 6 6-6 6" /></svg></>
                )}
              </button>
            )}
            {start && (
              <>
                <button className="submit" type="button" onClick={copyCommand}>
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    {clipboard === "copied" ? <path d="m4 12 5 5 11-11" /> : (
                      <><rect x="8" y="8" width="12" height="13" rx="2.5" /><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2" /></>
                    )}
                  </svg>
                  <span aria-live="polite">{clipboard === "copied" ? copy.copied : copy.copy}</span>
                </button>
                {clipboard === "manual" && <p className="manual" role="status">{copy.manual}</p>}
              </>
            )}
            {reload && (
              <button className="submit" type="button" onClick={() => window.location.reload()}>
                <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7" /></svg>
                {copy.reload}
              </button>
            )}
            <footer>
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="m12 2 8 3v6c0 5-3.8 9-8 11-4.2-2-8-6-8-11V5z" />
                <path d="m8.5 11.5 2.5 2.6 4.7-5" />
              </svg>
              <span>{provider ? copy.secured(providerNames[provider]) : copy.privacy}</span>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
