export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function getThemeColors() {
  return {
    bgPrimary: cssVar('--eruditor-bg-primary'),
    bgSecondary: cssVar('--eruditor-bg-secondary'),
    bgTertiary: cssVar('--eruditor-bg-tertiary'),
    textPrimary: cssVar('--eruditor-text-primary'),
    textSecondary: cssVar('--eruditor-text-secondary'),
    textTertiary: cssVar('--eruditor-text-tertiary'),
    accentPrimary: cssVar('--eruditor-accent-primary'),
    accentCiano: cssVar('--eruditor-accent-ciano'),
    accentMagenta: cssVar('--eruditor-accent-magenta'),
    accentDourado: cssVar('--eruditor-accent-dourado'),
    border: cssVar('--eruditor-border'),
    divider: cssVar('--eruditor-divider'),
    error: cssVar('--eruditor-error'),
    warning: cssVar('--eruditor-warning'),
    info: cssVar('--eruditor-info'),
    success: cssVar('--eruditor-success'),
  };
}

export type ThemeColors = ReturnType<typeof getThemeColors>;
