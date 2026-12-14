import React, { useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import DashboardIcon from "@mui/icons-material/Dashboard";
import KeyboardReturnIcon from "@mui/icons-material/KeyboardReturn";
import { Box } from "@mui/material";
import { AppProvider } from "@toolpad/core/AppProvider";
import { DashboardLayout } from "@toolpad/core/DashboardLayout";
import { createTheme } from "@mui/material/styles";
import LogoDinamico from "./LogoDinamico";
import { tienePermisoMenu } from "../../Utils/roles";
import DescriptionIcon from "@mui/icons-material/Description";
import GroupIcon from "@mui/icons-material/Group";
import SecurityIcon from "@mui/icons-material/Security";
import TourIcon from "@mui/icons-material/Tour";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import HistoryIcon from "@mui/icons-material/History";
import SegmentIcon from "@mui/icons-material/Segment";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import FloatingAiAssistant from "../AiAssistant/FloatingAiAssistant";

const theme = createTheme({
  cssVariables: {
    colorSchemeSelector: "data-toolpad-color-scheme",
  },
  colorSchemes: { light: true, dark: true },
});

const MODULOS = [
  {
    id: 1,
    segment: "Inicio",
    title: "Inicio",
    icon: <DashboardIcon />,
  },
  {
    id: 2,
    segment: "Visitas",
    title: "Visitas",
    icon: <TourIcon />,
  },
  {
    id: 3,
    segment: "Acuerdos",
    title: "Acuerdos",
    icon: <TaskAltIcon />,
  },
  {
    id: 9,
    segment: "AsistenteIA",
    title: "Asistente IA",
    icon: <AutoAwesomeIcon />,
  },
  {
    id: 8,
    segment: "Segmentos",
    title: "Segmentos",
    icon: <SegmentIcon />,
  },
  {
    id: 4,
    segment: "Usuarios",
    title: "Usuarios",
    icon: <GroupIcon />,
  },
  {
    id: 5,
    segment: "Roles",
    title: "Roles",
    icon: <SecurityIcon />,
  },
  {
    id: 6,
    segment: "Modulos",
    title: "Modulos",
    icon: <DescriptionIcon />,
  },
  {
    id: 7,
    segment: "Logs",
    title: "Logs",
    icon: <HistoryIcon />,
  },
];

const construirMenu = (role_id, userId) => {
  return MODULOS.map((modulo) => {
    // Asistente IA: únicamente disponible para el usuario ID 2
    if (modulo.id === 9 && userId !== 2) {
      return null;
    }

    // Mantener los permisos actuales por rol
    if (!tienePermisoMenu(role_id, modulo.id)) return null;
    if (!modulo.children) return modulo;

    const childrenFiltrados = modulo.children.filter((child) =>
      tienePermisoMenu(role_id, child.id),
    );

    if (childrenFiltrados.length === 0) return null; 

    return {
      ...modulo,
      children: childrenFiltrados,
    };
  }).filter(Boolean);
};

export default function Header({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  // Identificador del usuario
  const userId = Number(localStorage.getItem("id"));

  // Identificador del rol
  const role_id = Number(localStorage.getItem("role_id"));

  const router = useMemo(
    () => ({
      pathname: location.pathname,
      navigate: (path) => {
        if (path === "/manual-usuario") {
          window.open("/super-admin.pdf", "_blank", "noreferrer");
          return;
        }

        if (path === "/volver-intranet") {
          window.location.href =
            "https://ldrhsys.ldrhumanresources.com/Cliente/interfaces/Inicio.php";
          return;
        }

        navigate(path);
      },
    }),
    [location.pathname, navigate],
  );

  const menuItems = useMemo(() => {
    const baseMenu = construirMenu(role_id, userId);

    return [
      ...baseMenu,
      { kind: "divider" },
      
      {
        segment: "volver-intranet",
        title: "Regresar a la intranet",
        icon: <KeyboardReturnIcon />,
      },
      {
        segment: "manual-usuario",
        title: "Manual de usuario",
        icon: <DescriptionIcon />,
      },
    ];
  }, [role_id, userId]);

  return (
    <AppProvider
      navigation={menuItems}
      router={router}
      theme={theme}
      branding={{
        logo: <LogoDinamico />,
        title: "",
      }}
    >
      <DashboardLayout
        defaultSidebarCollapsed
        initialExpandedItems={[]}
        sx={{
          height: ["100vh", "100dvh"],
          width: "100%",
          "& main": {
            WebkitOverflowScrolling: "touch",
          },
        }}
      >
        <Box
          sx={{
            flex: "1 0 auto",
            width: "100%",
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {children}
          {/* Asistente flotante: únicamente usuario ID 2 */}
          {userId === 2 && <FloatingAiAssistant />}
        </Box>
      </DashboardLayout>
    </AppProvider>
  );
}
