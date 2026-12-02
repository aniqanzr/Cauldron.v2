export type Theme = "light" | "dark";

export const themeStorageKey = "cauldron-theme";

// Runs in <head> before the first paint, so a saved choice never flashes the other theme.
// With no saved choice, nothing is set and the CSS follows the device setting.
export const themeScript = `(function(){try{var t=localStorage.getItem("${themeStorageKey}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export function getEffectiveTheme(): Theme {
  const chosen = document.documentElement.getAttribute("data-theme");

  if (chosen === "light" || chosen === "dark") {
    return chosen;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);

  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch {
    // Storage can be blocked (private mode); the theme still applies for this visit.
  }

  syncThemeColor();
}

// The browser bar colour comes from <meta name="theme-color">, which only knows the device
// setting. Point it at the current ground colour so a chosen theme matches the bar too.
export function syncThemeColor() {
  const ground = getComputedStyle(document.documentElement).getPropertyValue("--ground").trim();

  if (!ground) {
    return;
  }

  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute("content", ground));
}
