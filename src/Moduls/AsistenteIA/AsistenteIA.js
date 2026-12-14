import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Drawer,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import AddCommentOutlinedIcon from "@mui/icons-material/AddCommentOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SyncRoundedIcon from "@mui/icons-material/SyncRounded";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import ViewSidebarOutlinedIcon from "@mui/icons-material/ViewSidebarOutlined";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ClearRoundedIcon from "@mui/icons-material/ClearRounded";
import Swal from "sweetalert2";

import Layout from "../../Components/Layout/Layout";
import RagContext from "../../Context/Rag/RagContext";
import useThemeTokens from "../../Utils/useThemeTokens";
import RagChatWorkspace from "../../Components/AiAssistant/RagChatWorkspace";
import { dateFormatter } from "../../Utils/dateFormatter";

function AsistenteIAContent() {
  const { tint, surface, surfaceElevated, subtleBorder } = useThemeTokens();
  const {
    status,
    conversations,
    activeConversationId,
    reindexing,
    fetchStatus,
    fetchConversations,
    selectConversation,
    startNewConversation,
    renameConversation,
    removeConversation,
    triggerReindex,
  } = useContext(RagContext);

  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchStatus();
    fetchConversations();
  }, [fetchStatus, fetchConversations]);

  const filteredConversations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) =>
      String(c.title || "")
        .toLowerCase()
        .includes(q)
    );
  }, [conversations, searchTerm]);

  const handlePromptRename = async (e, conv) => {
    e.stopPropagation();
    const { value: newTitle } = await Swal.fire({
      title: "Renombrar conversación",
      input: "text",
      inputValue: conv.title || "",
      showCancelButton: true,
      confirmButtonText: "Guardar",
      cancelButtonText: "Cancelar",
      inputValidator: (val) => {
        if (!val || !val.trim()) return "Escribe un título válido.";
        return null;
      },
    });

    if (newTitle && newTitle.trim() && newTitle.trim() !== conv.title) {
      await renameConversation(conv.id, newTitle.trim());
    }
  };

  const historyList = (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        backgroundColor: surfaceElevated,
      }}
    >
      <Box
        sx={{
          p: 1.75,
          borderBottom: `1px solid ${subtleBorder}`,
          display: "flex",
          flexDirection: "column",
          gap: 1.25,
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
        >
          <Typography variant="subtitle2" fontWeight={800} color="text.primary">
            Historial de consultas
          </Typography>
          <Button
            size="small"
            variant="contained"
            startIcon={<AddCommentOutlinedIcon />}
            onClick={() => {
              startNewConversation();
              setMobileHistoryOpen(false);
            }}
            sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700 }}
          >
            Nueva
          </Button>
        </Stack>

        {conversations.length > 2 && (
          <TextField
            size="small"
            placeholder="Buscar conversación..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 2,
                backgroundColor: surface,
                fontSize: "0.8rem",
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon sx={{ fontSize: 17 }} />
                  </InputAdornment>
                ),
                endAdornment: searchTerm ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setSearchTerm("")}
                    >
                      <ClearRoundedIcon sx={{ fontSize: 15 }} />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              },
            }}
          />
        )}
      </Box>

      <Box sx={{ flex: 1, overflowY: "auto", p: 1 }}>
        {filteredConversations.length === 0 ? (
          <Box sx={{ p: 3, textAlign: "center" }}>
            <ChatBubbleOutlineRoundedIcon
              sx={{ fontSize: 34, color: "text.disabled", mb: 1 }}
            />
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
            >
              {searchTerm
                ? "No hay conversaciones que coincidan con tu búsqueda."
                : "Tus conversaciones con el asistente aparecerán aquí."}
            </Typography>
          </Box>
        ) : (
          <List disablePadding>
            {filteredConversations.map((conv) => {
              const selected = activeConversationId === conv.id;
              return (
                <ListItemButton
                  key={conv.id}
                  selected={selected}
                  onClick={() => {
                    selectConversation(conv.id);
                    setMobileHistoryOpen(false);
                  }}
                  sx={{
                    borderRadius: 2,
                    mb: 0.5,
                    pr: 0.75,
                    alignItems: "flex-start",
                    "& .conv-actions": {
                      opacity: selected ? 0.85 : 0,
                      transition: "opacity 0.15s ease",
                    },
                    "&:hover .conv-actions": {
                      opacity: 1,
                    },
                  }}
                >
                  <ListItemText
                    primary={conv.title}
                    secondary={
                      dateFormatter(conv.last_message_at || conv.created_at) ||
                      ""
                    }
                    primaryTypographyProps={{
                      variant: "body2",
                      fontWeight: selected ? 700 : 500,
                      noWrap: true,
                    }}
                    secondaryTypographyProps={{
                      variant: "caption",
                    }}
                  />
                  <Stack
                    direction="row"
                    spacing={0.25}
                    className="conv-actions"
                    sx={{ ml: 0.5, mt: 0.25 }}
                  >
                    <Tooltip title="Renombrar">
                      <IconButton
                        size="small"
                        onClick={(e) => handlePromptRename(e, conv)}
                      >
                        <EditOutlinedIcon sx={{ fontSize: 15 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Eliminar">
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeConversation(conv.id);
                        }}
                      >
                        <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </ListItemButton>
              );
            })}
          </List>
        )}
      </Box>

      {status && (
        <Box
          sx={{
            p: 1.75,
            borderTop: `1px solid ${subtleBorder}`,
            backgroundColor: surface,
          }}
        >
          <Stack spacing={1}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography
                variant="caption"
                fontWeight={700}
                color="text.secondary"
              >
                Índice RAG MySQL
              </Typography>
              <Chip
                size="small"
                color={status.gemini_configured ? "success" : "warning"}
                label={status.gemini_configured ? "Gemini activo" : "Modo local"}
                sx={{ height: 20, fontSize: "0.68rem", fontWeight: 700 }}
              />
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {status.indexed_visits} / {status.total_active_visits} visitas
              indexadas · {status.embedded_chunks} vectores
            </Typography>
            {status.can_reindex && (
              <Button
                size="small"
                variant="outlined"
                fullWidth
                disabled={reindexing}
                onClick={() => triggerReindex(false)}
                startIcon={
                  reindexing ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <SyncRoundedIcon fontSize="small" />
                  )
                }
                sx={{
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 600,
                }}
              >
                {reindexing ? "Sincronizando..." : "Sincronizar índice"}
              </Button>
            )}
          </Stack>
        </Box>
      )}
    </Box>
  );

  return (
    <Box
      sx={{
        px: { xs: 1.25, sm: 2, md: 3 },
        py: { xs: 1.25, md: 2 },
        width: "100%",
        height: "calc(100dvh - 68px)",
        minHeight: 540,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Paper
        elevation={0}
        sx={{
          flex: 1,
          minHeight: 0,
          borderRadius: 3,
          overflow: "hidden",
          border: `1px solid ${subtleBorder}`,
          backgroundColor: surface,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Encabezado superior */}
        <Box
          sx={{
            px: { xs: 2, md: 2.75 },
            py: 1.5,
            backgroundColor: surfaceElevated,
            borderBottom: `1px solid ${subtleBorder}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 1.5,
          }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Tooltip
              title={
                desktopSidebarOpen
                  ? "Ocultar panel de historial"
                  : "Mostrar panel de historial"
              }
            >
              <IconButton
                size="small"
                onClick={() => setDesktopSidebarOpen((prev) => !prev)}
                sx={{
                  display: { xs: "none", md: "inline-flex" },
                  border: `1px solid ${subtleBorder}`,
                  borderRadius: 1.75,
                }}
              >
                <ViewSidebarOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Avatar
              variant="rounded"
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                bgcolor: tint(0.16),
                color: "primary.main",
              }}
            >
              <AutoAwesomeIcon fontSize="small" />
            </Avatar>
            <Box>
              <Typography
                variant="subtitle1"
                fontWeight={800}
                color="text.primary"
                sx={{ lineHeight: 1.2 }}
              >
                Asistente IA Comercial
              </Typography>
              <Typography variant="caption" color="text.secondary">
                RAG Híbrido · Voz Neuronal Humanoide + Métricas SQL Completas +
                Exportación a Excel
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center">
            {!desktopSidebarOpen && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<AddCommentOutlinedIcon />}
                onClick={startNewConversation}
                sx={{
                  display: { xs: "none", md: "inline-flex" },
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 600,
                }}
              >
                Nueva consulta
              </Button>
            )}

            <Button
              size="small"
              variant="outlined"
              startIcon={<HistoryRoundedIcon />}
              onClick={() => setMobileHistoryOpen(true)}
              sx={{
                display: { xs: "inline-flex", md: "none" },
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 600,
              }}
            >
              Historial
            </Button>
          </Stack>
        </Box>

        {/* Cuerpo dividido: Historial colapsable + Workspace amplio */}
        <Box sx={{ flex: 1, minHeight: 0, display: "flex" }}>
          {desktopSidebarOpen && (
            <Box
              sx={{
                width: 285,
                flexShrink: 0,
                borderRight: `1px solid ${subtleBorder}`,
                display: { xs: "none", md: "block" },
                height: "100%",
              }}
            >
              {historyList}
            </Box>
          )}

          <Box sx={{ flex: 1, minWidth: 0, height: "100%" }}>
            <RagChatWorkspace />
          </Box>
        </Box>
      </Paper>

      <Drawer
        anchor="left"
        open={mobileHistoryOpen}
        onClose={() => setMobileHistoryOpen(false)}
        PaperProps={{ sx: { width: 290 } }}
      >
        {historyList}
      </Drawer>
    </Box>
  );
}

export default function AsistenteIA() {
  return (
    <Layout>
      <AsistenteIAContent />
    </Layout>
  );
}
