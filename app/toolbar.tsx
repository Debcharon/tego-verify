import type { Locale } from "../lib/preferences";
import BrandMark from "./brand-mark";

type Props = {
  locale: Locale;
  onLocale: (locale: Locale) => void;
  onToggleTheme: () => void;
};

export default function Toolbar({ locale, onLocale, onToggleTheme }: Props) {
  const zh = locale === "zh";
  return (
    <header className="toolbar">
      <div className="brand">
        <BrandMark />
        <span>tego</span>
        <span className="product">Verify</span>
      </div>
      <div className="tools">
        <label className="language">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9.5" />
            <ellipse cx="12" cy="12" rx="4.2" ry="9.5" />
            <path d="M2.5 12h19" />
          </svg>
          <span>{zh ? "简体中文" : "English"}</span>
          <svg className="chevron" aria-hidden="true" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" /></svg>
          <select value={locale} aria-label={zh ? "语言" : "Language"}
            onChange={(event) => onLocale(event.target.value === "zh" ? "zh" : "en")}>
            <option value="en" lang="en">English</option>
            <option value="zh" lang="zh-CN">简体中文</option>
          </select>
        </label>
        <button type="button" className="theme" onClick={onToggleTheme}
          aria-label={zh ? "切换深浅色模式" : "Toggle light and dark mode"}>
          <svg className="sun" aria-hidden="true" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
          </svg>
          <svg className="moon" aria-hidden="true" viewBox="0 0 24 24">
            <path d="M20.8 14.1A9.1 9.1 0 0 1 9.9 3.2a9.1 9.1 0 1 0 10.9 10.9Z" />
          </svg>
        </button>
      </div>
    </header>
  );
}
