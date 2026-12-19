export type Locale = "en" | "zh";
export type Theme = "dark" | "light";
export type Appearance = { locale: Locale; theme: Theme };

const keys = { locale: "tego.verify.locale", theme: "tego.verify.theme" };

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function readPreferences(language: string): { locale: Locale; theme: Theme | null } {
  const locale = read(keys.locale);
  const theme = read(keys.theme);
  return {
    locale: locale === "zh" || locale === "en" ? locale : language.toLowerCase().startsWith("zh") ? "zh" : "en",
    theme: theme === "light" || theme === "dark" ? theme : null,
  };
}

// Store only explicit choices. A language change must not pin the current system theme.
export function savePreference<K extends keyof Appearance>(key: K, value: Appearance[K]) {
  try {
    window.localStorage.setItem(keys[key], value);
  } catch {
    // WebViews can deny storage. The current page still uses the in-memory choice.
  }
}
