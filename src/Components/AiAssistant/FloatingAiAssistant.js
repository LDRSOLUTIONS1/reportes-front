import React, { useContext } from "react";
import {
  Avatar,
  Box,
  Drawer,
  Fab,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import OpenInFullRoundedIcon from "@mui/icons-material/OpenInFullRounded";
import AddCommentOutlinedIcon from "@mui/icons-material/AddCommentOutlined";
import { useLocation, useNavigate } from "react-router-dom";

import RagContext from "../../Context/Rag/RagContext";
import useThemeTokens from "../../Utils/useThemeTokens";
import RagChatWorkspace from "./RagChatWorkspace";

export default function FloatingAiAssistant() {
  const location = useLocation();
  const navigate = useNavigate();
  const { tint, surface, surfaceElevated, subtleBorder } = useThemeTokens();

  const { drawerOpen, setDrawerOpen, startNewConversation } =
    useContext(RagContext);

  // En la vista dedicada /AsistenteIA ocultamos el botón flotante para no duplicar la UI
  const isDedicatedPage = location.pathname
    .toLowerCase()
    .startsWith("/asistenteia");

  if (isDedicatedPage) {
    return null;
  }

  const handleOpenFullModule = () => {
    setDrawerOpen(false);
    navigate("/AsistenteIA");
  };

  return (
    <>
      <Tooltip title="Asistente Comercial IA" placement="left">
        <Fab
          color="primary"
          aria-label="Abrir Asistente IA"
          onClick={() => setDrawerOpen(true)}
          sx={{
            position: "fixed",
            bottom: { xs: 18, md: 26 },
            right: { xs: 18, md: 26 },
            zIndex: (theme) => theme.zIndex.drawer - 1,
            boxShadow: "0 8px 24px rgba(2, 132, 199, 0.38)",
          }}
        >
          <AutoAwesomeIcon />
        </Fab>
      </Tooltip>

      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: {
            width: { xs: "100%", sm: 440 },
            backgroundColor: surface,
            backgroundImage: "none",
            display: "flex",
            flexDirection: "column",
          },
        }}
      >
        <Box
          sx={{
            px: 2,
            py: 1.5,
            backgroundColor: surfaceElevated,
            borderBottom: `1px solid ${subtleBorder}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Avatar
              variant="rounded"
              sx={{
                width: 36,
                height: 36,
                borderRadius: 2,
                bgcolor: tint(0.16),
                color: "primary.main",
              }}
            >
              <AutoAwesomeIcon fontSize="small" />
            </Avatar>
            <Box>
              <Typography
                variant="subtitle2"
                fontWeight={800}
                color="text.primary"
              >
                Asistente Comercial IA
              </Typography>
              <Typography variant="caption" color="text.secondary">
                RAG Híbrido · Voz Neuronal + Datos Completos
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={0.5} alignItems="center">
            <Tooltip title="Nueva consulta">
              <IconButton size="small" onClick={startNewConversation}>
                <AddCommentOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Abrir módulo completo">
              <IconButton size="small" onClick={handleOpenFullModule}>
                <OpenInFullRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Cerrar">
              <IconButton size="small" onClick={() => setDrawerOpen(false)}>
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Box>

        <Box sx={{ flex: 1, minHeight: 0 }}>
          <RagChatWorkspace
            compact
            onNavigateCitation={() => setDrawerOpen(false)}
          />
        </Box>
      </Drawer>
    </>
  );
}
