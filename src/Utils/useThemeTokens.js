import { useEffect, useState } from "react";
import { alpha, useTheme, useColorScheme } from "@mui/material/styles";

const readDomScheme = () => {
  if (typeof document === "undefined") return null;
  return document.documentElement.getAttribute("data-toolpad-color-scheme");
};

/**
 * Hook unificado para temas claros y oscuros bajo @toolpad/core + MUI CSS Variables.
 * Debe usarse preferentemente dentro de <Layout>, pero incluye respaldo reactivo
 * leyendo el atributo data-toolpad-color-scheme del DOM.
 */
export default function useThemeTokens() {
  const theme = useTheme();
  const { mode, systemMode } = useColorScheme();
  const [domScheme, setDomScheme] = useState(readDomScheme);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const root = document.documentElement;
    setDomScheme(root.getAttribute("data-toolpad-color-scheme"));

    const observer = new MutationObserver(() => {
      setDomScheme(root.getAttribute("data-toolpad-color-scheme"));
    });

    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-toolpad-color-scheme"],
    });

    return () => observer.disconnect();
  }, []);

  const hookScheme = mode === "system" ? systemMode : mode;
  const effectiveScheme = hookScheme || domScheme || theme.palette?.mode || "light";
  const isDark = effectiveScheme === "dark";
  const p = theme.vars?.palette ?? theme.palette;

  const tint = (opacity) =>
    theme.vars
      ? `rgba(${p.primary.mainChannel} / ${opacity})`
      : alpha(p.primary.main, opacity);

  const surface = isDark ? "#181C24" : "#FFFFFF";
  const surfaceElevated = isDark ? "#1E2430" : "#F8FAFC";
  const surfaceChart = isDark ? "#141820" : "#FFFFFF";
  const subtleBorder = isDark ? "rgba(255, 255, 255, 0.1)" : p.divider;

  return {
    theme,
    p,
    isDark,
    tint,
    surface,
    surfaceElevated,
    surfaceChart,
    subtleBorder,
  };
}
