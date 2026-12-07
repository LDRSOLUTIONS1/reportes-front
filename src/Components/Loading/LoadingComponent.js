import React, { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Box, Typography, useMediaQuery } from "@mui/material";
import { useColorScheme } from "@mui/material/styles";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import LogoBlanco from "../Layout/Img/logoblanco.png";
import LogoNegro from "../Layout/Img/logonegro.png";

const IOS_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, sans-serif';

const IOS_EASE = [0.22, 1, 0.36, 1];

const TOOLPAD_MODE_KEY = "toolpad-mode";
const TOOLPAD_SCHEME_ATTR = "data-toolpad-color-scheme";

function readStoredMode() {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(TOOLPAD_MODE_KEY);
    if (raw) {
      const normalized = raw.replace(/^"|"$/g, "");
      if (
        normalized === "dark" ||
        normalized === "light" ||
        normalized === "system"
      ) {
        return normalized;
      }
    }
  } catch (e) {
    // Ignorar errores de acceso a localStorage
  }

  const attr = document.documentElement?.getAttribute(TOOLPAD_SCHEME_ATTR);
  if (attr === "dark" || attr === "light") return attr;

  return null;
}

function useIsDarkMode() {
  const { mode, systemMode } = useColorScheme();
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");
  const [storedMode, setStoredMode] = useState(readStoredMode);

  useEffect(() => {
    const syncMode = () => setStoredMode(readStoredMode());

    window.addEventListener("storage", syncMode);

    let observer;
    if (typeof MutationObserver !== "undefined" && document.documentElement) {
      observer = new MutationObserver(syncMode);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: [TOOLPAD_SCHEME_ATTR],
      });
    }

    return () => {
      window.removeEventListener("storage", syncMode);
      observer?.disconnect();
    };
  }, []);

  const activeMode = mode ?? storedMode ?? "system";
  if (activeMode === "dark") return true;
  if (activeMode === "light") return false;
  return systemMode ? systemMode === "dark" : prefersDark;
}

function getLoadingPalette(isDark) {
  if (isDark) {
    return {
      backdropBg: "#040711",
      backdropGradient:
        "radial-gradient(ellipse 80% 55% at 50% 0%, rgba(10, 132, 255, 0.18) 0%, rgba(4, 7, 17, 0) 70%)",
      orbPrimaryLoading:
        "radial-gradient(circle, rgba(10, 132, 255, 0.40) 0%, rgba(10, 132, 255, 0) 68%)",
      orbPrimarySuccess:
        "radial-gradient(circle, rgba(48, 209, 88, 0.38) 0%, rgba(48, 209, 88, 0) 68%)",
      orbSecondaryLoading:
        "radial-gradient(circle, rgba(56, 189, 248, 0.30) 0%, rgba(99, 102, 241, 0.16) 42%, rgba(56, 189, 248, 0) 70%)",
      orbSecondarySuccess:
        "radial-gradient(circle, rgba(52, 211, 153, 0.32) 0%, rgba(52, 211, 153, 0) 68%)",
      cardShadowLoading:
        "0 28px 80px rgba(0, 0, 0, 0.72), 0 0 46px rgba(10, 132, 255, 0.24)",
      cardShadowSuccess:
        "0 28px 80px rgba(0, 0, 0, 0.72), 0 0 46px rgba(48, 209, 88, 0.28)",
      rimLoading:
        "conic-gradient(from 0deg, rgba(255,255,255,0.10) 0deg, #0A84FF 70deg, #7DD3FC 125deg, #FFFFFF 150deg, rgba(255,255,255,0.10) 215deg, #6366F1 295deg, rgba(255,255,255,0.10) 360deg)",
      rimSuccess:
        "conic-gradient(from 0deg, rgba(255,255,255,0.12) 0deg, #34D399 80deg, #D1FAE5 130deg, rgba(255,255,255,0.12) 220deg, #10B981 300deg, rgba(255,255,255,0.12) 360deg)",
      panelBg:
        "linear-gradient(165deg, rgba(20, 28, 46, 0.84) 0%, rgba(10, 14, 24, 0.90) 100%)",
      panelShadow:
        "inset 0 1px 0 rgba(255, 255, 255, 0.28), inset 0 -1px 0 rgba(255, 255, 255, 0.06)",
      panelSheen:
        "linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.02) 38%, transparent 58%)",
      logo: LogoBlanco,
      logoFilterLoading:
        "brightness(1.12) drop-shadow(0 0 18px rgba(56, 189, 248, 0.36))",
      logoFilterSuccess:
        "brightness(1.12) drop-shadow(0 0 18px rgba(52, 211, 153, 0.42))",
      ringHalo:
        "radial-gradient(circle, rgba(56, 189, 248, 0.24) 0%, rgba(10, 132, 255, 0.08) 58%, transparent 78%)",
      ringArcStops: ["#E0F2FE", "#38BDF8", "#0A84FF"],
      ringTrackFill: "rgba(255, 255, 255, 0.04)",
      ringTrackStroke: "rgba(255, 255, 255, 0.14)",
      ringArcGlow: "drop-shadow(0 0 10px rgba(56, 189, 248, 0.7))",
      ringSpecularStroke: "rgba(255, 255, 255, 0.9)",
      ringSpecularGlow: "drop-shadow(0 0 8px rgba(255, 255, 255, 0.95))",
      percentColor: "#FFFFFF",
      percentShadow: "0 0 18px rgba(56, 189, 248, 0.55)",
      percentSymbolColor: "#7DD3FC",
      successWavePrimary: "#34D399",
      successWavePrimaryShadow: "0 0 18px rgba(52, 211, 153, 0.65)",
      successWaveSecondary: "#A7F3D0",
      successBadgeGlow: "drop-shadow(0 0 24px rgba(48, 209, 88, 0.55))",
      successSphereStroke: "rgba(255, 255, 255, 0.45)",
      titleColor: "#FFFFFF",
      titleShadow: "0 2px 18px rgba(255, 255, 255, 0.25)",
      pillBgLoading: "rgba(56, 189, 248, 0.14)",
      pillBgSuccess: "rgba(48, 209, 88, 0.16)",
      pillBorderLoading: "1px solid rgba(125, 211, 252, 0.3)",
      pillBorderSuccess: "1px solid rgba(52, 211, 153, 0.4)",
      pillDotLoading: "#38BDF8",
      pillDotSuccess: "#34D399",
      pillDotGlowLoading: "0 0 10px #38BDF8",
      pillDotGlowSuccess: "0 0 10px #34D399",
      pillTextLoading: "#F8FAFC",
      pillTextSuccess: "#F8FAFC",
      barTrackBg: "rgba(255, 255, 255, 0.14)",
      barTrackShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.4)",
      barFillLoading:
        "linear-gradient(90deg, #0A84FF 0%, #38BDF8 68%, #FFFFFF 100%)",
      barFillSuccess:
        "linear-gradient(90deg, #10B981 0%, #34D399 60%, #D1FAE5 100%)",
      barShadowLoading: "0 0 16px rgba(56, 189, 248, 0.8)",
      barShadowSuccess: "0 0 16px rgba(52, 211, 153, 0.85)",
      barGloss:
        "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.9) 50%, transparent 100%)",
    };
  }

  return {
    backdropBg: "#F4F7FB",
    backdropGradient:
      "radial-gradient(ellipse 80% 55% at 50% 0%, rgba(25, 118, 210, 0.14) 0%, rgba(244, 247, 251, 0) 70%)",
    orbPrimaryLoading:
      "radial-gradient(circle, rgba(25, 118, 210, 0.24) 0%, rgba(25, 118, 210, 0) 68%)",
    orbPrimarySuccess:
      "radial-gradient(circle, rgba(16, 185, 129, 0.24) 0%, rgba(16, 185, 129, 0) 68%)",
    orbSecondaryLoading:
      "radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, rgba(99, 102, 241, 0.12) 42%, rgba(56, 189, 248, 0) 70%)",
    orbSecondarySuccess:
      "radial-gradient(circle, rgba(52, 211, 153, 0.22) 0%, rgba(52, 211, 153, 0) 68%)",
    cardShadowLoading:
      "0 24px 64px rgba(15, 23, 42, 0.12), 0 0 40px rgba(25, 118, 210, 0.14)",
    cardShadowSuccess:
      "0 24px 64px rgba(15, 23, 42, 0.12), 0 0 40px rgba(16, 185, 129, 0.18)",
    rimLoading:
      "conic-gradient(from 0deg, rgba(15, 23, 42, 0.06) 0deg, #1976D2 70deg, #38BDF8 125deg, #BAE6FD 150deg, rgba(15, 23, 42, 0.06) 215deg, #6366F1 295deg, rgba(15, 23, 42, 0.06) 360deg)",
    rimSuccess:
      "conic-gradient(from 0deg, rgba(15, 23, 42, 0.06) 0deg, #10B981 80deg, #6EE7B7 130deg, rgba(15, 23, 42, 0.06) 220deg, #059669 300deg, rgba(15, 23, 42, 0.06) 360deg)",
    panelBg:
      "linear-gradient(165deg, rgba(255, 255, 255, 0.92) 0%, rgba(248, 250, 252, 0.88) 100%)",
    panelShadow:
      "inset 0 1px 0 rgba(255, 255, 255, 0.95), inset 0 -1px 0 rgba(15, 23, 42, 0.06)",
    panelSheen:
      "linear-gradient(135deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.16) 38%, transparent 58%)",
    logo: LogoNegro,
    logoFilterLoading: "drop-shadow(0 4px 12px rgba(25, 118, 210, 0.14))",
    logoFilterSuccess: "drop-shadow(0 4px 12px rgba(16, 185, 129, 0.18))",
    ringHalo:
      "radial-gradient(circle, rgba(25, 118, 210, 0.15) 0%, rgba(56, 189, 248, 0.06) 58%, transparent 78%)",
    ringArcStops: ["#38BDF8", "#1976D2", "#0D47A1"],
    ringTrackFill: "rgba(25, 118, 210, 0.04)",
    ringTrackStroke: "rgba(15, 23, 42, 0.10)",
    ringArcGlow: "drop-shadow(0 0 8px rgba(25, 118, 210, 0.35))",
    ringSpecularStroke: "rgba(25, 118, 210, 0.78)",
    ringSpecularGlow: "drop-shadow(0 0 6px rgba(56, 189, 248, 0.55))",
    percentColor: "#0F172A",
    percentShadow: "none",
    percentSymbolColor: "#1976D2",
    successWavePrimary: "#10B981",
    successWavePrimaryShadow: "0 0 14px rgba(16, 185, 129, 0.45)",
    successWaveSecondary: "#34D399",
    successBadgeGlow: "drop-shadow(0 10px 22px rgba(16, 185, 129, 0.35))",
    successSphereStroke: "rgba(255, 255, 255, 0.85)",
    titleColor: "#0F172A",
    titleShadow: "none",
    pillBgLoading: "rgba(25, 118, 210, 0.08)",
    pillBgSuccess: "rgba(16, 185, 129, 0.10)",
    pillBorderLoading: "1px solid rgba(25, 118, 210, 0.22)",
    pillBorderSuccess: "1px solid rgba(16, 185, 129, 0.30)",
    pillDotLoading: "#1976D2",
    pillDotSuccess: "#10B981",
    pillDotGlowLoading: "0 0 8px rgba(25, 118, 210, 0.55)",
    pillDotGlowSuccess: "0 0 8px rgba(16, 185, 129, 0.55)",
    pillTextLoading: "#0F172A",
    pillTextSuccess: "#065F46",
    barTrackBg: "rgba(15, 23, 42, 0.09)",
    barTrackShadow: "inset 0 1px 2px rgba(15, 23, 42, 0.08)",
    barFillLoading:
      "linear-gradient(90deg, #1565C0 0%, #1976D2 55%, #38BDF8 100%)",
    barFillSuccess:
      "linear-gradient(90deg, #059669 0%, #10B981 60%, #34D399 100%)",
    barShadowLoading: "0 0 10px rgba(25, 118, 210, 0.40)",
    barShadowSuccess: "0 0 10px rgba(16, 185, 129, 0.45)",
    barGloss:
      "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.75) 50%, transparent 100%)",
  };
}

function LuminousOrbitalRing({ value, reducedMotion, palette }) {
  const size = 108;
  const strokeWidth = 5.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(Math.max(value, 0), 100);
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <Box
      sx={{
        position: "relative",
        width: size,
        height: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Inner luminous halo */}
      <Box
        aria-hidden="true"
        sx={{
          position: "absolute",
          inset: 10,
          borderRadius: "50%",
          background: palette.ringHalo,
          animation: reducedMotion
            ? "none"
            : "iosCorePulse 2.4s ease-in-out infinite",
          "@keyframes iosCorePulse": {
            "0%, 100%": { transform: "scale(0.95)", opacity: 0.75 },
            "50%": { transform: "scale(1.06)", opacity: 1 },
          },
        }}
      />

      {/* Main progress ring */}
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{
          transform: "rotate(-90deg)",
          display: "block",
          overflow: "visible",
        }}
      >
        <defs>
          <linearGradient id="iosVibrantArc" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.ringArcStops[0]} />
            <stop offset="45%" stopColor={palette.ringArcStops[1]} />
            <stop offset="100%" stopColor={palette.ringArcStops[2]} />
          </linearGradient>
        </defs>

        {/* Glass track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill={palette.ringTrackFill}
          stroke={palette.ringTrackStroke}
          strokeWidth={strokeWidth}
        />

        {/* Determinate glowing progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#iosVibrantArc)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            filter: palette.ringArcGlow,
          }}
        />
      </svg>

      {/* Smooth orbiting specular light sweep */}
      {!reducedMotion && (
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            inset: 0,
            animation:
              "iosOrbitSpin 1.45s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite",
            "@keyframes iosOrbitSpin": {
              "0%": { transform: "rotate(0deg)" },
              "100%": { transform: "rotate(360deg)" },
            },
          }}
        >
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            style={{ display: "block", overflow: "visible" }}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={palette.ringSpecularStroke}
              strokeWidth={strokeWidth - 1}
              strokeLinecap="round"
              strokeDasharray={`22 ${circumference - 22}`}
              style={{
                filter: palette.ringSpecularGlow,
              }}
            />
          </svg>
        </Box>
      )}

      {/* Tabular percentage in the center */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Box sx={{ display: "inline-flex", alignItems: "baseline", gap: "1px" }}>
          <Typography
            component="span"
            sx={{
              fontFamily: IOS_FONT,
              fontSize: "1.6rem",
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: "-0.03em",
              fontVariantNumeric: "tabular-nums",
              color: palette.percentColor,
              textShadow: palette.percentShadow,
            }}
          >
            {Math.round(clamped)}
          </Typography>
          <Typography
            component="span"
            sx={{
              fontFamily: IOS_FONT,
              fontSize: "0.875rem",
              fontWeight: 600,
              lineHeight: 1,
              color: palette.percentSymbolColor,
            }}
          >
            %
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

LuminousOrbitalRing.propTypes = {
  value: PropTypes.number.isRequired,
  reducedMotion: PropTypes.bool.isRequired,
  palette: PropTypes.object.isRequired,
};

function ApplePaySuccessBadge({ reducedMotion, palette }) {
  const size = 108;

  return (
    <Box
      sx={{
        position: "relative",
        width: size,
        height: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Dual radiant shockwave rings */}
      {!reducedMotion && (
        <>
          <motion.div
            initial={{ scale: 0.72, opacity: 0.75 }}
            animate={{ scale: 1.52, opacity: 0 }}
            transition={{ duration: 0.75, ease: IOS_EASE }}
            style={{
              position: "absolute",
              inset: 4,
              borderRadius: "50%",
              border: `2px solid ${palette.successWavePrimary}`,
              boxShadow: palette.successWavePrimaryShadow,
              pointerEvents: "none",
            }}
          />
          <motion.div
            initial={{ scale: 0.8, opacity: 0.5 }}
            animate={{ scale: 1.32, opacity: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease: IOS_EASE }}
            style={{
              position: "absolute",
              inset: 4,
              borderRadius: "50%",
              border: `2px solid ${palette.successWaveSecondary}`,
              pointerEvents: "none",
            }}
          />
        </>
      )}

      <svg
        width={size}
        height={size}
        viewBox="0 0 108 108"
        style={{
          display: "block",
          overflow: "visible",
          filter: palette.successBadgeGlow,
        }}
      >
        <defs>
          <linearGradient
            id="iosSuccessSphere"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="55%" stopColor="#30D158" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>

        <motion.circle
          cx="54"
          cy="54"
          r="46"
          fill="url(#iosSuccessSphere)"
          stroke={palette.successSphereStroke}
          strokeWidth="2"
          initial={reducedMotion ? { scale: 1 } : { scale: 0.65, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 360, damping: 20 }}
        />

        <motion.path
          d="M34 55.5 L47.5 69 L75 41"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={
            reducedMotion ? { pathLength: 1 } : { pathLength: 0, opacity: 0 }
          }
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            duration: 0.36,
            delay: reducedMotion ? 0 : 0.1,
            ease: IOS_EASE,
          }}
        />
      </svg>
    </Box>
  );
}

ApplePaySuccessBadge.propTypes = {
  reducedMotion: PropTypes.bool.isRequired,
  palette: PropTypes.object.isRequired,
};

function GlossyProgressBar({ value, showSuccess, reducedMotion, palette }) {
  const clamped = Math.min(Math.max(value, 0), 100);

  return (
    <Box
      role="progressbar"
      aria-label="Progreso de carga"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      sx={{
        position: "relative",
        width: "100%",
        height: 6,
        borderRadius: 999,
        backgroundColor: palette.barTrackBg,
        boxShadow: palette.barTrackShadow,
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          position: "relative",
          height: "100%",
          width: `${clamped}%`,
          borderRadius: 999,
          background: showSuccess
            ? palette.barFillSuccess
            : palette.barFillLoading,
          boxShadow: showSuccess
            ? palette.barShadowSuccess
            : palette.barShadowLoading,
          transition: "background 0.35s ease, box-shadow 0.35s ease",
          overflow: "hidden",
          "&::after":
            !showSuccess && !reducedMotion
              ? {
                content: '""',
                position: "absolute",
                inset: 0,
                background: palette.barGloss,
                transform: "translateX(-100%)",
                animation: "iosGlossSweep 1.25s ease-in-out infinite",
              }
              : undefined,
          "@keyframes iosGlossSweep": {
            "0%": { transform: "translateX(-100%)" },
            "100%": { transform: "translateX(200%)" },
          },
        }}
      />
    </Box>
  );
}

GlossyProgressBar.propTypes = {
  value: PropTypes.number.isRequired,
  showSuccess: PropTypes.bool.isRequired,
  reducedMotion: PropTypes.bool.isRequired,
  palette: PropTypes.object.isRequired,
};

export default function LoadingComponent({
  loading = true,
  showLogo = true,
  title = "Cargando información",
}) {
  const isDark = useIsDarkMode();
  const palette = useMemo(() => getLoadingPalette(isDark), [isDark]);
  const reducedMotion = Boolean(useReducedMotion());
  const [progress, setProgress] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const progressRef = useRef(0);

  useEffect(() => {
    let rafId;

    if (loading) {
      progressRef.current = 0;
      setProgress(0);
      setShowSuccess(false);

      let lastTime = performance.now();

      const tickLoading = (now) => {
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        const target = 92;
        const current = progressRef.current;
        const next =
          current + (target - current) * (1 - Math.exp(-dt * 1.25));

        progressRef.current = next;
        setProgress(next);

        if (target - next > 0.05) {
          rafId = requestAnimationFrame(tickLoading);
        }
      };

      rafId = requestAnimationFrame(tickLoading);
      return () => cancelAnimationFrame(rafId);
    }

    const startValue = progressRef.current;
    const duration = reducedMotion ? 80 : 240;
    const startTime = performance.now();

    const tickComplete = (now) => {
      const elapsed = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const next = startValue + (100 - startValue) * eased;

      progressRef.current = next;
      setProgress(next);

      if (elapsed < 1) {
        rafId = requestAnimationFrame(tickComplete);
      } else {
        setShowSuccess(true);
      }
    };

    rafId = requestAnimationFrame(tickComplete);
    return () => cancelAnimationFrame(rafId);
  }, [loading, reducedMotion]);

  const subtitle = showSuccess
    ? "Bienvenido a Informes de Visitas Comerciales"
    : progress < 42
      ? "Verificando tu sesión"
      : "Preparando tu sesión";

  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: reducedMotion ? 0.15 : 0.36, ease: IOS_EASE },
      }}
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: 2500,
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        backgroundColor: palette.backdropBg,
        backgroundImage: palette.backdropGradient,
        transition: "background-color 0.3s ease",
        px: 2,
      }}
    >
      {/* Vivid Apple-style aurora glow orbs */}
      <Box
        component={motion.div}
        aria-hidden="true"
        animate={
          reducedMotion
            ? undefined
            : {
              x: [-36, 36, -36],
              y: [-24, 28, -24],
              scale: [1, 1.12, 1],
            }
        }
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        sx={{
          position: "absolute",
          width: 460,
          height: 460,
          borderRadius: "50%",
          top: "calc(50% - 290px)",
          left: "calc(50% - 330px)",
          background: showSuccess
            ? palette.orbPrimarySuccess
            : palette.orbPrimaryLoading,
          filter: "blur(56px)",
          pointerEvents: "none",
          transition: "background 0.55s ease",
        }}
      />

      <Box
        component={motion.div}
        aria-hidden="true"
        animate={
          reducedMotion
            ? undefined
            : {
              x: [32, -32, 32],
              y: [24, -24, 24],
              scale: [1.08, 0.94, 1.08],
            }
        }
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        sx={{
          position: "absolute",
          width: 420,
          height: 420,
          borderRadius: "50%",
          bottom: "calc(50% - 290px)",
          right: "calc(50% - 320px)",
          background: showSuccess
            ? palette.orbSecondarySuccess
            : palette.orbSecondaryLoading,
          filter: "blur(58px)",
          pointerEvents: "none",
          transition: "background 0.55s ease",
        }}
      />

      {/* Luminous rotating rim wrapper (Apple Intelligence style) */}
      <Box
        component={motion.div}
        initial={
          reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 18 }
        }
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={
          reducedMotion
            ? { opacity: 0 }
            : {
              opacity: 0,
              scale: 0.96,
              y: -10,
              transition: { duration: 0.3, ease: IOS_EASE },
            }
        }
        transition={{
          type: "spring",
          stiffness: 270,
          damping: 24,
          mass: 0.85,
        }}
        sx={{
          position: "relative",
          zIndex: 1,
          width: "min(360px, 100%)",
          p: "1.5px",
          borderRadius: "30px",
          overflow: "hidden",
          boxShadow: showSuccess
            ? palette.cardShadowSuccess
            : palette.cardShadowLoading,
          transition: "box-shadow 0.5s ease",
        }}
      >
        {/* Spinning luminous glass edge */}
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            inset: "-60%",
            background: showSuccess ? palette.rimSuccess : palette.rimLoading,
            animation: reducedMotion
              ? "none"
              : "iosRimSpin 5.5s linear infinite",
            "@keyframes iosRimSpin": {
              "0%": { transform: "rotate(0deg)" },
              "100%": { transform: "rotate(360deg)" },
            },
          }}
        />

        {/* Inner crystalline glass panel */}
        <Box
          sx={{
            position: "relative",
            zIndex: 1,
            px: 4,
            py: 4.5,
            textAlign: "center",
            borderRadius: "28.5px",
            background: palette.panelBg,
            backdropFilter: "blur(36px) saturate(200%)",
            WebkitBackdropFilter: "blur(36px) saturate(200%)",
            boxShadow: palette.panelShadow,
            overflow: "hidden",
            "&::before": {
              content: '""',
              position: "absolute",
              inset: 0,
              background: palette.panelSheen,
              pointerEvents: "none",
            },
          }}
        >
          {showLogo && (
            <Box
              sx={{
                position: "relative",
                mb: 3,
                display: "flex",
                justifyContent: "center",
              }}
            >
              <Box
                component="img"
                src={palette.logo}
                alt="LDR Solutions"
                sx={{
                  height: 46,
                  width: "auto",
                  opacity: 1,
                  userSelect: "none",
                  filter: showSuccess
                    ? palette.logoFilterSuccess
                    : palette.logoFilterLoading,
                  transition: "filter 0.45s ease",
                }}
              />
            </Box>
          )}

          {/* Hero animated orbital ring / Apple Pay success badge */}
          <Box
            sx={{
              position: "relative",
              height: 114,
              mb: 2.75,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <AnimatePresence mode="wait" initial={false}>
              {!showSuccess ? (
                <motion.div
                  key="orbital-loader"
                  initial={
                    reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.88 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : {
                        opacity: 0,
                        scale: 0.72,
                        transition: { duration: 0.18 },
                      }
                  }
                  transition={{ duration: 0.28, ease: IOS_EASE }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <LuminousOrbitalRing
                    value={progress}
                    reducedMotion={reducedMotion}
                    palette={palette}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="success-badge"
                  initial={
                    reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.76 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 360, damping: 20 }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ApplePaySuccessBadge
                    reducedMotion={reducedMotion}
                    palette={palette}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </Box>

          {/* Title */}
          <Box sx={{ minHeight: 32, mb: 1.5 }}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={showSuccess ? "title-done" : "title-loading"}
                initial={
                  reducedMotion ? { opacity: 1 } : { opacity: 0, y: 7 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -7, transition: { duration: 0.16 } }
                }
                transition={{ duration: 0.24, ease: IOS_EASE }}
              >
                <Typography
                  component="h2"
                  sx={{
                    fontFamily: IOS_FONT,
                    fontSize: "1.2rem",
                    fontWeight: 700,
                    letterSpacing: "-0.02em",
                    color: palette.titleColor,
                    textShadow: palette.titleShadow,
                    lineHeight: 1.25,
                  }}
                >
                  {showSuccess ? "¡Todo listo!" : title}
                </Typography>
              </motion.div>
            </AnimatePresence>
          </Box>

          {/* iOS Dynamic Island-style live status pill */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              mb: 3,
              minHeight: 30,
            }}
          >
            <Box
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 1,
                px: 1.75,
                py: 0.55,
                borderRadius: 999,
                backgroundColor: showSuccess
                  ? palette.pillBgSuccess
                  : palette.pillBgLoading,
                border: showSuccess
                  ? palette.pillBorderSuccess
                  : palette.pillBorderLoading,
                transition:
                  "background-color 0.35s ease, border-color 0.35s ease",
              }}
            >
              <Box
                aria-hidden="true"
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  backgroundColor: showSuccess
                    ? palette.pillDotSuccess
                    : palette.pillDotLoading,
                  boxShadow: showSuccess
                    ? palette.pillDotGlowSuccess
                    : palette.pillDotGlowLoading,
                  animation:
                    !showSuccess && !reducedMotion
                      ? "iosDotPulse 1.3s ease-in-out infinite"
                      : "none",
                  "@keyframes iosDotPulse": {
                    "0%, 100%": { opacity: 1, transform: "scale(1)" },
                    "50%": { opacity: 0.45, transform: "scale(0.8)" },
                  },
                }}
              />

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={subtitle}
                  initial={
                    reducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -4, transition: { duration: 0.14 } }
                  }
                  transition={{ duration: 0.22, ease: IOS_EASE }}
                >
                  <Typography
                    variant="caption"
                    component="span"
                    sx={{
                      display: "block",
                      fontFamily: IOS_FONT,
                      fontSize: "0.8125rem",
                      fontWeight: 500,
                      color: showSuccess
                        ? palette.pillTextSuccess
                        : palette.pillTextLoading,
                      letterSpacing: "0.005em",
                    }}
                  >
                    {subtitle}
                  </Typography>
                </motion.div>
              </AnimatePresence>
            </Box>
          </Box>

          <GlossyProgressBar
            value={progress}
            showSuccess={showSuccess}
            reducedMotion={reducedMotion}
            palette={palette}
          />
        </Box>
      </Box>
    </Box>
  );
}

LoadingComponent.propTypes = {
  loading: PropTypes.bool,
  showLogo: PropTypes.bool,
  title: PropTypes.string,
};
