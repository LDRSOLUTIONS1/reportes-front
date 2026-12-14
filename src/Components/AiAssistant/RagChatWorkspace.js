import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { keyframes } from "@emotion/react";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import PersonIcon from "@mui/icons-material/Person";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import LaunchRoundedIcon from "@mui/icons-material/LaunchRounded";
import StorageRoundedIcon from "@mui/icons-material/StorageRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import TipsAndUpdatesOutlinedIcon from "@mui/icons-material/TipsAndUpdatesOutlined";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import EventBusyRoundedIcon from "@mui/icons-material/EventBusyRounded";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import BusinessCenterOutlinedIcon from "@mui/icons-material/BusinessCenterOutlined";
import VolumeUpRoundedIcon from "@mui/icons-material/VolumeUpRounded";
import VolumeOffRoundedIcon from "@mui/icons-material/VolumeOffRounded";
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import PauseRoundedIcon from "@mui/icons-material/PauseRounded";
import MicNoneRoundedIcon from "@mui/icons-material/MicNoneRounded";
import GraphicEqRoundedIcon from "@mui/icons-material/GraphicEqRounded";
import RecordVoiceOverRoundedIcon from "@mui/icons-material/RecordVoiceOverRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import ContactsOutlinedIcon from "@mui/icons-material/ContactsOutlined";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import AutorenewRoundedIcon from "@mui/icons-material/AutorenewRounded";
import AttachFileRoundedIcon from "@mui/icons-material/AttachFileRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import SpeedRoundedIcon from "@mui/icons-material/SpeedRounded";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import ThumbUpOffAltRoundedIcon from "@mui/icons-material/ThumbUpOffAltRounded";
import ThumbDownOffAltRoundedIcon from "@mui/icons-material/ThumbDownOffAltRounded";
import TaskAltRoundedIcon from "@mui/icons-material/TaskAltRounded";
import HeadphonesRoundedIcon from "@mui/icons-material/HeadphonesRounded";
import * as XLSX from "xlsx";
import Swal from "sweetalert2";
import { useLocation, useNavigate } from "react-router-dom";

import RagContext from "../../Context/Rag/RagContext";
import useThemeTokens from "../../Utils/useThemeTokens";
import MarkdownContent from "./MarkdownContent";

const SPEECH_RATES = [1, 1.15, 1.3];

function resolveLivePageContext(pathname) {
  const path = String(pathname || "");
  const visitMatch = path.match(/\/detallevisita\/(\d+)/i);
  if (visitMatch) {
    const id = Number(visitMatch[1]);
    return {
      path,
      visit_id: id,
      module: `Detalle de Visita #${id}`,
    };
  }
  if (/\/acuerdos/i.test(path)) {
    return { path, module: "Seguimiento de Acuerdos Comerciales" };
  }
  if (/\/visitas/i.test(path)) {
    return { path, module: "Módulo de Visitas Comerciales" };
  }
  return { path, module: "Asistente Comercial IA" };
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || "");
      resolve(raw.includes(",") ? raw.split(",")[1] : raw);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function stripAttachmentBadgeFromUserContent(content) {
  const str = String(content || "");
  if (str.startsWith("📎 ") && str.includes("\n")) {
    return str.slice(str.indexOf("\n") + 1).trim();
  }
  return str;
}

function AgreementActionCard({ proposal, onExecute }) {
  const { isDark, surface, surfaceElevated, subtleBorder } = useThemeTokens();
  const [dueDate, setDueDate] = useState(proposal.new_due_date || "");
  const [reason, setReason] = useState(proposal.reason || "");
  const [executing, setExecuting] = useState(false);
  const [resultState, setResultState] = useState(null); // 'done' | 'dismissed'
  const [statusMessage, setStatusMessage] = useState("");

  const actionLabels = {
    complete: {
      title: "Completar acuerdo comercial",
      btn: "Confirmar completado",
      color: "success",
    },
    reschedule: {
      title: "Reprogramar acuerdo comercial",
      btn: "Confirmar nueva fecha",
      color: "warning",
    },
    cancel: {
      title: "Cancelar acuerdo comercial",
      btn: "Confirmar cancelación",
      color: "error",
    },
  };

  const cfg = actionLabels[proposal.action_type] || actionLabels.complete;

  const handleConfirm = async () => {
    if (proposal.action_type === "reschedule" && !dueDate) {
      Swal.fire("Fecha requerida", "Selecciona la nueva fecha compromiso.", "warning");
      return;
    }
    if (
      (proposal.action_type === "reschedule" || proposal.action_type === "cancel") &&
      !reason.trim()
    ) {
      Swal.fire("Motivo requerido", "Indica brevemente el motivo para registrar en bitácora.", "warning");
      return;
    }

    setExecuting(true);
    try {
      const resp = await onExecute(proposal, {
        new_due_date: dueDate,
        reason: reason.trim(),
      });
      setResultState("done");
      setStatusMessage(resp?.message || "Acción aplicada correctamente.");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "No fue posible aplicar la acción sobre el acuerdo.";
      Swal.fire("No se pudo aplicar", msg, "error");
    } finally {
      setExecuting(false);
    }
  };

  if (resultState === "dismissed") {
    return null;
  }

  return (
    <Paper
      elevation={0}
      sx={{
        mt: 1.25,
        p: 1.75,
        borderRadius: 2.5,
        backgroundColor: isDark
          ? "rgba(15, 23, 42, 0.55)"
          : surfaceElevated,
        border: `1.5px solid ${
          resultState === "done"
            ? "rgba(16, 185, 129, 0.55)"
            : subtleBorder
        }`,
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
        sx={{ mb: 0.75 }}
      >
        <Stack direction="row" spacing={0.8} alignItems="center">
          <TaskAltRoundedIcon
            color={resultState === "done" ? "success" : cfg.color}
            sx={{ fontSize: 18 }}
          />
          <Typography variant="subtitle2" fontWeight={800}>
            {cfg.title} · Acuerdo #{proposal.agreement_id}
          </Typography>
        </Stack>
        <Chip
          size="small"
          color={resultState === "done" ? "success" : cfg.color}
          variant={resultState === "done" ? "filled" : "outlined"}
          label={
            resultState === "done"
              ? "Aplicado"
              : `Actual: ${proposal.current_status}`
          }
          sx={{ height: 21, fontSize: "0.68rem", fontWeight: 700 }}
        />
      </Stack>

      <Typography variant="body2" fontWeight={700} sx={{ mb: 0.25 }}>
        {proposal.cuenta}
      </Typography>
      <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
        <strong>Compromiso:</strong> {proposal.acuerdo} ·{" "}
        <strong>Responsable:</strong> {proposal.responsable} ·{" "}
        <strong>Fecha actual:</strong> {proposal.current_due_date || "N/D"}
      </Typography>

      {resultState === "done" ? (
        <Alert severity="success" variant="outlined" sx={{ py: 0.25, borderRadius: 2 }}>
          <Typography variant="caption" fontWeight={700}>
            {statusMessage}
          </Typography>
        </Alert>
      ) : (
        <>
          {proposal.action_type === "reschedule" && (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              sx={{ mb: 1.25 }}
            >
              <TextField
                label="Nueva fecha compromiso"
                type="date"
                size="small"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{
                  minWidth: 180,
                  "& .MuiOutlinedInput-root": { backgroundColor: surface },
                }}
              />
              <TextField
                label="Motivo de reprogramación"
                size="small"
                fullWidth
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                sx={{
                  "& .MuiOutlinedInput-root": { backgroundColor: surface },
                }}
              />
            </Stack>
          )}

          {proposal.action_type === "cancel" && (
            <TextField
              label="Motivo de cancelación"
              size="small"
              fullWidth
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              sx={{
                mb: 1.25,
                "& .MuiOutlinedInput-root": { backgroundColor: surface },
              }}
            />
          )}

          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button
              size="small"
              color="inherit"
              disabled={executing}
              onClick={() => setResultState("dismissed")}
              sx={{ textTransform: "none", fontSize: "0.75rem", fontWeight: 600 }}
            >
              Descartar
            </Button>
            <Button
              size="small"
              variant="contained"
              color={cfg.color}
              disabled={executing}
              onClick={handleConfirm}
              startIcon={
                executing ? (
                  <CircularProgress size={13} color="inherit" />
                ) : (
                  <CheckRoundedIcon sx={{ fontSize: 15 }} />
                )
              }
              sx={{
                borderRadius: 1.75,
                textTransform: "none",
                fontSize: "0.75rem",
                fontWeight: 700,
              }}
            >
              {executing ? "Aplicando..." : cfg.btn}
            </Button>
          </Stack>
        </>
      )}
    </Paper>
  );
}

const eqPulse = keyframes`
  0%, 100% { transform: scaleY(0.35); }
  50% { transform: scaleY(1); }
`;

const micRing = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.45); }
  70% { box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
  100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
`;

const SUGGESTED_PROMPTS = [
  {
    title: "Desempeño por gerente regional",
    badge: "Tabla comparativa",
    prompt:
      "Dame una tabla comparativa de visitas registradas, clientes visitados y días en campo por gerente regional.",
  },
  {
    title: "Acuerdos vencidos y urgentes",
    badge: "Seguimiento crítico",
    prompt:
      "Muéstrame en una tabla los acuerdos de seguimiento vencidos o próximos a vencer en los siguientes 7 días con cuenta, responsable y fecha compromiso.",
  },
  {
    title: "Demanda de modelos y unidades Demo",
    badge: "Pipeline comercial",
    prompt:
      "¿Cuáles son los modelos más solicitados por clientes y leads, y qué empresas han pedido unidad Demo? Preséntalo en tabla.",
  },
  {
    title: "Flotas, ventas históricas y eventos",
    badge: "Flota y ventas",
    prompt:
      "Muéstrame en tabla la composición de flotas actuales por marca, el historial de ventas por año y los eventos comerciales registrados por los usuarios.",
  },
  {
    title: "Capacitaciones y directorio de contactos",
    badge: "Talento y cuentas",
    prompt:
      "Dame una tabla con las capacitaciones impartidas, total de personas capacitadas y el directorio de contactos clave capturados en visitas.",
  },
];

const QUICK_ACTIONS = [
  {
    label: "Graficar KPIs",
    icon: <BarChartRoundedIcon sx={{ fontSize: 15 }} />,
    mode: "send",
    text: "Genera una gráfica interactiva y tabla comparativa con las visitas registradas, clientes visitados y días en campo por gerente regional.",
  },
  {
    label: "Acuerdos críticos",
    icon: <EventBusyRoundedIcon sx={{ fontSize: 15 }} />,
    mode: "send",
    text: "Lista en una tabla todos los acuerdos vencidos y los que vencen en los próximos 7 días con responsable y cuenta.",
  },
  {
    label: "Flotas y ventas",
    icon: <LocalShippingOutlinedIcon sx={{ fontSize: 15 }} />,
    mode: "send",
    text: "Analiza en tabla las flotas actuales de clientes por marca, el historial de ventas/compras por año y eventos comerciales.",
  },
  {
    label: "Capacitaciones",
    icon: <SchoolOutlinedIcon sx={{ fontSize: 15 }} />,
    mode: "send",
    text: "Muéstrame en tabla todas las capacitaciones impartidas, temas principales y total de personas capacitadas.",
  },
  {
    label: "Contactos clave",
    icon: <ContactsOutlinedIcon sx={{ fontSize: 15 }} />,
    mode: "send",
    text: "Dame una tabla con el directorio de contactos registrados en clientes directos (empresa, nombre, puesto, teléfono y correo) y participantes en distribuidores.",
  },
  {
    label: "Indicadores red",
    icon: <StorefrontOutlinedIcon sx={{ fontSize: 15 }} />,
    mode: "send",
    text: "Dame una tabla con los indicadores comerciales por modelo (BP, Whole YTD, Retail YTD, Inventario y Back Order) y top leads.",
  },
  {
    label: "Expediente de cuenta...",
    icon: <BusinessCenterOutlinedIcon sx={{ fontSize: 15 }} />,
    mode: "prefill",
    text: "Dame el expediente histórico completo (visitas, contactos, flota, historial de ventas, eventos, capacitaciones, acuerdos e indicadores) de la cuenta: ",
  },
];

export default function RagChatWorkspace({
  compact = false,
  onNavigateCitation,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark, tint, surface, surfaceElevated, subtleBorder } =
    useThemeTokens();

  const {
    status,
    conversations,
    activeConversationId,
    messages,
    latestSuggestions,
    sending,
    loadingConversation,
    autoSpeak,
    setAutoSpeak,
    selectedVoice,
    setSelectedVoice,
    speechRate,
    setSpeechRate,
    availableVoices,
    speakingMessageId,
    isSpeechPaused,
    loadingSpeechMessageId,
    transcribingAudio,
    restoredDraft,
    consumeRestoredDraft,
    speakMessage,
    togglePauseSpeaking,
    stopSpeaking,
    cancelPendingQuery,
    transcribeVoiceBlob,
    sendMessage,
    editSentMessage,
    regenerateLastResponse,
    executeAgreementAction,
    downloadVisitPdf,
    submitMessageFeedback,
    fetchStatus,
  } = useContext(RagContext);

  const [input, setInput] = useState("");
  const [copiedMsgId, setCopiedMsgId] = useState(null);
  const [feedbackByMsg, setFeedbackByMsg] = useState({});
  const [downloadingPdfId, setDownloadingPdfId] = useState(null);
  const [voiceMenuAnchor, setVoiceMenuAnchor] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [elapsedQuerySeconds, setElapsedQuerySeconds] = useState(0);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingDraft, setEditingDraft] = useState("");
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [parsingFiles, setParsingFiles] = useState(false);

  const scrollEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const browserRecognitionRef = useRef(null);
  const cancelRecordingRef = useRef(false);

  const pageContext = useMemo(
    () => resolveLivePageContext(location.pathname),
    [location.pathname]
  );

  const activeVoiceObj =
    availableVoices.find((v) => v.id === selectedVoice) || availableVoices[0];
  const shortVoiceName = activeVoiceObj
    ? String(activeVoiceObj.label).split("·")[0].trim()
    : "Elena";

  useEffect(() => {
    if (!status) {
      fetchStatus();
    }
  }, [status, fetchStatus]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, latestSuggestions]);

  // Restaurar texto si el usuario pausó/detuvo una consulta en curso
  useEffect(() => {
    if (restoredDraft) {
      setInput((prev) => (prev.trim() ? prev : restoredDraft));
      consumeRestoredDraft();
      setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
    }
  }, [restoredDraft, consumeRestoredDraft]);

  // Contador en vivo mientras el asistente procesa la consulta
  useEffect(() => {
    if (!sending) {
      setElapsedQuerySeconds(0);
      return undefined;
    }
    setElapsedQuerySeconds(0);
    const interval = setInterval(() => {
      setElapsedQuerySeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [sending]);

  const cleanupRecordingResources = useCallback(() => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setRecordingSeconds(0);
  }, []);

  useEffect(() => {
    return () => {
      cancelRecordingRef.current = true;
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          /* ignore */
        }
      }
      if (browserRecognitionRef.current) {
        try {
          browserRecognitionRef.current.abort();
        } catch {
          /* ignore */
        }
      }
      cleanupRecordingResources();
    };
  }, [cleanupRecordingResources]);

  const handleOpenVisit = (visitId) => {
    if (!visitId) return;
    if (onNavigateCitation) {
      onNavigateCitation();
    }
    navigate(`/DetalleVisita/${visitId}`);
  };

  const handleOpenRoute = (route) => {
    if (!route) return;
    if (onNavigateCitation) {
      onNavigateCitation();
    }
    navigate(route);
  };

  const handleCopyMessage = async (msgId, content) => {
    try {
      await navigator.clipboard.writeText(String(content || ""));
      setCopiedMsgId(msgId);
      setTimeout(() => {
        setCopiedMsgId((prev) => (prev === msgId ? null : prev));
      }, 2000);
    } catch {
      /* portapapeles no disponible */
    }
  };

  const handleSend = useCallback(
    async (customPrompt, options = {}) => {
      const isCustom = typeof customPrompt === "string";
      const textToSend = isCustom ? customPrompt : input;
      const attachmentsToSend = isCustom ? [] : pendingAttachments;

      if ((!textToSend.trim() && attachmentsToSend.length === 0) || sending) {
        return;
      }

      if (!isCustom) {
        setInput("");
        setPendingAttachments([]);
      }

      await sendMessage(textToSend, {
        ...options,
        pageContext,
        attachments: attachmentsToSend,
      });
    },
    [input, pendingAttachments, sending, sendMessage, pageContext]
  );

  const handleStartEditMessage = (msg) => {
    if (sending) return;
    setEditingMsgId(msg.id);
    setEditingDraft(stripAttachmentBadgeFromUserContent(msg.content));
  };

  const handleCancelEditMessage = () => {
    setEditingMsgId(null);
    setEditingDraft("");
  };

  const handleSaveEditMessage = async (msgId) => {
    const clean = editingDraft.trim();
    if (!clean || sending) return;
    setEditingMsgId(null);
    setEditingDraft("");
    await editSentMessage(msgId, clean, { pageContext });
  };

  const handleCycleSpeechRate = () => {
    const currentIdx = SPEECH_RATES.findIndex(
      (r) => Math.abs(r - (speechRate || 1)) < 0.05
    );
    const nextRate = SPEECH_RATES[(currentIdx + 1) % SPEECH_RATES.length];
    setSpeechRate(nextRate);
  };

  const handleTriggerDailyBriefing = () => {
    if (sending) return;
    handleSend(
      "Dame mi briefing ejecutivo de hoy: acuerdos que vencen hoy, vencidos prioritarios, compromisos de los próximos 7 días, últimas visitas registradas y oportunidades comerciales clave.",
      { triggerAutoSpeak: true }
    );
  };

  const handleDownloadCitedPdf = async (visitId) => {
    if (!visitId || downloadingPdfId === visitId) return;
    setDownloadingPdfId(visitId);
    try {
      await downloadVisitPdf(visitId);
    } catch {
      Swal.fire(
        "No disponible",
        `No se pudo descargar el PDF de la Visita #${visitId}.`,
        "warning"
      );
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const handleRateMessage = (msgId, rating) => {
    if (!msgId || typeof msgId !== "number") return;
    setFeedbackByMsg((prev) => ({ ...prev, [msgId]: rating }));
    submitMessageFeedback(msgId, rating);
  };

  const handleFileChange = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;

    if (pendingAttachments.length + files.length > 4) {
      Swal.fire(
        "Máximo 4 archivos",
        "Puedes adjuntar hasta 4 archivos por consulta.",
        "info"
      );
      return;
    }

    setParsingFiles(true);
    const parsedItems = [];

    try {
      for (const file of files) {
        const ext = (file.name.split(".").pop() || "").toLowerCase();
        const mime = (file.type || "").toLowerCase();

        if (["xlsx", "xls", "csv"].includes(ext)) {
          const buffer = await readFileAsArrayBuffer(file);
          const workbook = XLSX.read(buffer, { type: "array" });
          const sheetSummaries = workbook.SheetNames.slice(0, 4).map(
            (sheetName) => {
              const sheet = workbook.Sheets[sheetName];
              const csvText = XLSX.utils.sheet_to_csv(sheet, { FS: " | " });
              const rows = csvText
                .split(/\r?\n/)
                .filter((line) => line.replace(/\|/g, "").trim() !== "")
                .slice(0, 320);
              return `### Hoja: ${sheetName}\n${rows.join("\n")}`;
            }
          );
          parsedItems.push({
            id: `${file.name}-${Date.now()}-${Math.random()}`,
            name: file.name,
            badge: `${workbook.SheetNames.length} hoja(s)`,
            kind: "text",
            mime_type: "text/plain",
            text_content: sheetSummaries.join("\n\n").slice(0, 48000),
          });
        } else if (
          ["txt", "md", "json", "log"].includes(ext) ||
          mime.startsWith("text/")
        ) {
          const rawText = await readFileAsText(file);
          parsedItems.push({
            id: `${file.name}-${Date.now()}-${Math.random()}`,
            name: file.name,
            badge: "Texto",
            kind: "text",
            mime_type: "text/plain",
            text_content: rawText.slice(0, 48000),
          });
        } else if (ext === "pdf" || mime === "application/pdf" || mime.startsWith("image/")) {
          if (file.size > 8 * 1024 * 1024) {
            Swal.fire(
              "Archivo demasiado grande",
              `El archivo ${file.name} supera el límite de 8 MB para lectura directa.`,
              "warning"
            );
            continue;
          }
          const b64 = await readFileAsBase64(file);
          parsedItems.push({
            id: `${file.name}-${Date.now()}-${Math.random()}`,
            name: file.name,
            badge: ext === "pdf" ? "PDF" : "Imagen",
            kind: "inline_media",
            mime_type:
              ext === "pdf"
                ? "application/pdf"
                : mime || "image/png",
            data_base64: b64,
          });
        } else {
          Swal.fire(
            "Formato no compatible",
            `Usa archivos Excel (.xlsx, .csv), PDF, Imágenes (.png, .jpg) o Texto (.txt) para ${file.name}.`,
            "info"
          );
        }
      }

      if (parsedItems.length > 0) {
        setPendingAttachments((prev) => [...prev, ...parsedItems].slice(0, 4));
        setTimeout(() => {
          inputRef.current?.focus();
        }, 40);
      }
    } catch (err) {
      console.error("Error procesando archivo adjunto:", err);
      Swal.fire(
        "Error al leer archivo",
        "No se pudo procesar el archivo seleccionado.",
        "error"
      );
    } finally {
      setParsingFiles(false);
    }
  };

  const handleExportConversation = () => {
    if (!messages || messages.length === 0) return;
    const activeConv = conversations.find((c) => c.id === activeConversationId);
    const title = activeConv?.title || "Consulta Asistente Comercial IA";
    const nowStr = new Date().toLocaleString("es-MX");

    const lines = [
      `# ${title}`,
      `Exportado el: ${nowStr}`,
      "",
      "---",
      "",
    ];

    messages.forEach((m) => {
      const speaker =
        m.role === "user" ? "## Usuario" : "## Asistente Comercial IA";
      lines.push(speaker);
      lines.push("");
      lines.push(String(m.content || ""));
      if (Array.isArray(m.citations) && m.citations.length > 0) {
        lines.push("");
        lines.push(
          `**Fuentes:** ${m.citations.map((c) => c.label).join(" | ")}`
        );
      }
      lines.push("");
      lines.push("---");
      lines.push("");
    });

    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateTag = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `Conversacion_IA_${dateTag}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const startBrowserSpeechRecognition = useCallback(() => {
    const SpeechRec =
      typeof window !== "undefined" &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRec) {
      Swal.fire(
        "Micrófono no compatible",
        "Tu navegador no soporta captura directa de voz. Prueba con Chrome o Edge.",
        "info"
      );
      return;
    }

    stopSpeaking();
    const recognition = new SpeechRec();
    browserRecognitionRef.current = recognition;
    recognition.lang = "es-MX";
    recognition.interimResults = true;
    recognition.continuous = false;

    let finalTranscript = "";

    recognition.onstart = () => {
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    };

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcriptPiece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcriptPiece + " ";
        } else {
          interim += transcriptPiece;
        }
      }
      setInput((finalTranscript + interim).trim());
    };

    recognition.onerror = () => {
      cleanupRecordingResources();
    };

    recognition.onend = () => {
      cleanupRecordingResources();
      const cleanFinal = finalTranscript.trim();
      if (cleanFinal && !cancelRecordingRef.current) {
        setInput("");
        handleSend(cleanFinal, { triggerAutoSpeak: true });
      }
      cancelRecordingRef.current = false;
    };

    cancelRecordingRef.current = false;
    recognition.start();
  }, [cleanupRecordingResources, handleSend, stopSpeaking]);

  const handleToggleMicrophone = async () => {
    if (sending || transcribingAudio) return;

    // Si ya está grabando, detener y procesar
    if (isRecording) {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      } else if (browserRecognitionRef.current) {
        browserRecognitionRef.current.stop();
      }
      return;
    }

    stopSpeaking();
    cancelRecordingRef.current = false;

    // Si falta GEMINI_API_KEY o no existe MediaRecorder, usar reconocimiento nativo instantáneo
    const canUseGeminiRecorder =
      Boolean(status?.gemini_configured) &&
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== "undefined";

    if (!canUseGeminiRecorder) {
      startBrowserSpeechRecognition();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const preferredTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ];
      const chosenMime =
        preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || "";

      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || chosenMime || "audio/webm";
        const chunks = [...audioChunksRef.current];
        audioChunksRef.current = [];
        const wasCancelled = cancelRecordingRef.current;
        cancelRecordingRef.current = false;
        cleanupRecordingResources();

        if (wasCancelled || chunks.length === 0) return;

        const audioBlob = new Blob(chunks, { type: mimeType });
        if (audioBlob.size < 400) return;

        try {
          const transcript = await transcribeVoiceBlob(audioBlob, mimeType);
          if (transcript) {
            await handleSend(transcript, { triggerAutoSpeak: true });
          }
        } catch (err) {
          console.warn("Error transcribiendo con Gemini, intenta de nuevo:", err);
          Swal.fire(
            "No se escuchó con claridad",
            "No pudimos transcribir el audio. Intenta hablar un poco más cerca del micrófono.",
            "warning"
          );
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      cleanupRecordingResources();
      Swal.fire(
        "Permiso de micrófono requerido",
        "Habilita el acceso al micrófono en tu navegador para conversar por voz con el asistente.",
        "warning"
      );
    }
  };

  const handleCancelRecording = () => {
    cancelRecordingRef.current = true;
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    } else if (browserRecognitionRef.current) {
      browserRecognitionRef.current.abort();
      cleanupRecordingResources();
    } else {
      cleanupRecordingResources();
    }
  };

  const handlePreviewVoice = (voiceObj) => {
    setSelectedVoice(voiceObj.id);
    setVoiceMenuAnchor(null);
    const shortName = String(voiceObj.label).split("·")[0].trim();
    speakMessage(
      {
        id: `voice-preview-${voiceObj.id}`,
        spoken_text: `Hola, soy ${shortName}, tu asistente de inteligencia comercial. Puedo leerte con voz natural los reportes de visitas, flotas, historial de ventas, capacitaciones, contactos y acuerdos que registran los usuarios.`,
      },
      voiceObj.id
    );
  };

  const formatDuration = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const handleQuickAction = (action) => {
    if (sending) return;
    if (action.mode === "prefill") {
      setInput(action.text);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
      return;
    }
    handleSend(action.text);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape" && sending) {
      e.preventDefault();
      cancelPendingQuery();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getLoadingStageLabel = (secs) => {
    if (secs <= 3) {
      return "Analizando tu consulta y alcance de permisos...";
    }
    if (secs <= 9) {
      return "Ejecutando herramientas SQL y búsqueda vectorial en reportes...";
    }
    return "Estructurando respuesta ejecutiva y guion de voz humanoide...";
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        backgroundColor: surface,
      }}
    >
      {/* Barra superior de Voz Humanoide (Gemini 3.8 TTS + Auto-lectura) */}
      <Box
        sx={{
          px: compact ? 1.75 : { xs: 2, md: 3.5 },
          py: 0.85,
          borderBottom: `1px solid ${subtleBorder}`,
          backgroundColor: surfaceElevated,
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
          flexWrap="wrap"
          useFlexGap
          sx={{ maxWidth: compact ? "100%" : 1240, mx: "auto" }}
        >
          <Stack direction="row" spacing={0.85} alignItems="center" flexWrap="wrap" useFlexGap>
            <Tooltip title="Elegir personalidad de voz humanoide (Gemini 3.8 Neural TTS)">
              <Chip
                size="small"
                clickable
                onClick={(e) => setVoiceMenuAnchor(e.currentTarget)}
                icon={<RecordVoiceOverRoundedIcon sx={{ fontSize: 15 }} />}
                deleteIcon={<KeyboardArrowDownRoundedIcon sx={{ fontSize: 16 }} />}
                onDelete={(e) => setVoiceMenuAnchor(e.currentTarget)}
                label={`Voz: ${shortVoiceName}`}
                sx={{
                  fontWeight: 700,
                  fontSize: "0.73rem",
                  backgroundColor: surface,
                  border: `1px solid ${subtleBorder}`,
                }}
              />
            </Tooltip>

            <Tooltip
              title={
                autoSpeak
                  ? "El asistente leerá en voz alta cada respuesta automáticamente"
                  : "Activar para que el asistente hable automáticamente al responder"
              }
            >
              <Chip
                size="small"
                clickable
                onClick={() => setAutoSpeak((prev) => !prev)}
                icon={
                  autoSpeak ? (
                    <VolumeUpRoundedIcon sx={{ fontSize: 15 }} />
                  ) : (
                    <VolumeOffRoundedIcon sx={{ fontSize: 15 }} />
                  )
                }
                label={autoSpeak ? "Auto-voz activa" : "Auto-voz"}
                color={autoSpeak ? "primary" : "default"}
                variant={autoSpeak ? "filled" : "outlined"}
                sx={{
                  fontWeight: 700,
                  fontSize: "0.73rem",
                  borderColor: autoSpeak ? undefined : subtleBorder,
                }}
              />
            </Tooltip>

            <Tooltip title="Cambiar velocidad de lectura de voz">
              <Chip
                size="small"
                clickable
                onClick={handleCycleSpeechRate}
                icon={<SpeedRoundedIcon sx={{ fontSize: 15 }} />}
                label={`${speechRate || 1}x`}
                variant="outlined"
                sx={{
                  fontWeight: 700,
                  fontSize: "0.72rem",
                  borderColor: subtleBorder,
                }}
              />
            </Tooltip>

            <Tooltip title="Generar y escuchar en voz humanoide tu resumen ejecutivo del día">
              <Chip
                size="small"
                clickable
                disabled={sending}
                onClick={handleTriggerDailyBriefing}
                icon={<HeadphonesRoundedIcon sx={{ fontSize: 15 }} />}
                label="Briefing de hoy"
                color="secondary"
                variant="outlined"
                sx={{
                  fontWeight: 700,
                  fontSize: "0.72rem",
                }}
              />
            </Tooltip>

            {messages.length > 0 && (
              <Tooltip title="Descargar transcripción completa de esta conversación (.md)">
                <Chip
                  size="small"
                  clickable
                  onClick={handleExportConversation}
                  icon={<DownloadRoundedIcon sx={{ fontSize: 15 }} />}
                  label="Exportar chat"
                  variant="outlined"
                  sx={{
                    fontWeight: 600,
                    fontSize: "0.72rem",
                    borderColor: subtleBorder,
                  }}
                />
              </Tooltip>
            )}
          </Stack>

          {(speakingMessageId || loadingSpeechMessageId) && (
            <Stack direction="row" spacing={0.65} alignItems="center">
              <Stack
                direction="row"
                spacing={0.35}
                alignItems="center"
                sx={{ height: 16, px: 0.5 }}
              >
                {[0, 0.18, 0.34, 0.12].map((delay, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      width: 3,
                      height: 14,
                      borderRadius: 1,
                      bgcolor: "primary.main",
                      transformOrigin: "center",
                      animation:
                        speakingMessageId && !isSpeechPaused
                          ? `${eqPulse} 0.75s ease-in-out ${delay}s infinite`
                          : "none",
                      opacity: loadingSpeechMessageId || isSpeechPaused ? 0.45 : 1,
                    }}
                  />
                ))}
              </Stack>
              <Typography
                variant="caption"
                fontWeight={700}
                color="primary.main"
              >
                {loadingSpeechMessageId
                  ? "Sintetizando voz..."
                  : isSpeechPaused
                    ? `${shortVoiceName} en pausa`
                    : `${shortVoiceName} hablando`}
              </Typography>

              {speakingMessageId && (
                <Button
                  size="small"
                  color="primary"
                  variant="outlined"
                  onClick={togglePauseSpeaking}
                  startIcon={
                    isSpeechPaused ? (
                      <PlayArrowRoundedIcon sx={{ fontSize: 14 }} />
                    ) : (
                      <PauseRoundedIcon sx={{ fontSize: 14 }} />
                    )
                  }
                  sx={{
                    py: 0.1,
                    px: 0.85,
                    minWidth: 0,
                    height: 23,
                    borderRadius: 1.5,
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    textTransform: "none",
                  }}
                >
                  {isSpeechPaused ? "Reanudar" : "Pausar"}
                </Button>
              )}

              <Button
                size="small"
                color="error"
                variant="outlined"
                onClick={stopSpeaking}
                startIcon={<StopRoundedIcon sx={{ fontSize: 14 }} />}
                sx={{
                  py: 0.1,
                  px: 0.9,
                  minWidth: 0,
                  height: 23,
                  borderRadius: 1.5,
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  textTransform: "none",
                }}
              >
                Silenciar
              </Button>
            </Stack>
          )}
        </Stack>

        <Menu
          anchorEl={voiceMenuAnchor}
          open={Boolean(voiceMenuAnchor)}
          onClose={() => setVoiceMenuAnchor(null)}
          PaperProps={{
            sx: {
              borderRadius: 2.5,
              minWidth: 270,
              border: `1px solid ${subtleBorder}`,
            },
          }}
        >
          <Box sx={{ px: 2, py: 1 }}>
            <Typography variant="caption" fontWeight={800} color="text.secondary">
              VOCES NEURALES HUMANOIDES (GEMINI 3.8)
            </Typography>
          </Box>
          <Divider />
          {availableVoices.map((v) => {
            const isSelected = v.id === selectedVoice;
            return (
              <MenuItem
                key={v.id}
                selected={isSelected}
                onClick={() => {
                  setSelectedVoice(v.id);
                  setVoiceMenuAnchor(null);
                }}
                sx={{ py: 0.9, gap: 1 }}
              >
                <ListItemIcon sx={{ minWidth: 28 }}>
                  {isSelected ? (
                    <CheckRoundedIcon color="primary" fontSize="small" />
                  ) : (
                    <RecordVoiceOverRoundedIcon
                      fontSize="small"
                      sx={{ color: "text.disabled" }}
                    />
                  )}
                </ListItemIcon>
                <ListItemText
                  primary={v.label}
                  secondary={`Voz ${v.gender}`}
                  primaryTypographyProps={{
                    variant: "body2",
                    fontWeight: isSelected ? 700 : 500,
                  }}
                  secondaryTypographyProps={{
                    variant: "caption",
                  }}
                />
                <Tooltip title="Escuchar muestra de esta voz">
                  <IconButton
                    size="small"
                    edge="end"
                    color="primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePreviewVoice(v);
                    }}
                  >
                    <PlayArrowRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </MenuItem>
            );
          })}
        </Menu>
      </Box>

      {/* Contexto inteligente automático cuando el usuario está viendo una visita específica */}
      {pageContext?.visit_id > 0 && (
        <Box
          sx={{
            px: compact ? 1.75 : { xs: 2, md: 3.5 },
            py: 0.75,
            backgroundColor: isDark
              ? "rgba(56, 189, 248, 0.08)"
              : "rgba(2, 132, 199, 0.06)",
            borderBottom: `1px solid ${subtleBorder}`,
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            useFlexGap
            sx={{ maxWidth: compact ? "100%" : 1240, mx: "auto" }}
          >
            <Stack direction="row" spacing={0.65} alignItems="center">
              <PlaceOutlinedIcon
                sx={{ fontSize: 16, color: "primary.main" }}
              />
              <Typography
                variant="caption"
                fontWeight={700}
                color="text.primary"
              >
                Contexto activo: Visita #{pageContext.visit_id}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={0.65}>
              <Chip
                size="small"
                clickable
                disabled={sending}
                color="primary"
                variant="outlined"
                label="Resumir y leer esta visita"
                onClick={() =>
                  handleSend(
                    `Hazme un resumen ejecutivo completo de esta Visita #${pageContext.visit_id} con sus acuerdos, contactos y puntos clave.`,
                    { triggerAutoSpeak: true }
                  )
                }
                sx={{ height: 22, fontSize: "0.7rem", fontWeight: 700 }}
              />
            </Stack>
          </Stack>
        </Box>
      )}

      {/* Aviso informativo cuando falta GEMINI_API_KEY */}
      {status && !status.gemini_configured && (
        <Box sx={{ px: compact ? 2 : 3, pt: 1.5 }}>
          <Alert
            severity="warning"
            variant="outlined"
            sx={{ borderRadius: 2, py: 0.5 }}
          >
            <Typography variant="caption" sx={{ display: "block" }}>
              <strong>Modo local activo:</strong> Agrega{" "}
              <code>GEMINI_API_KEY</code> en <code>reportes-api/.env</code> para
              activar embeddings vectoriales y respuestas generativas con Gemini.
            </Typography>
          </Alert>
        </Box>
      )}

      {/* Área de mensajes */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          px: compact ? 2 : { xs: 2, md: 3.5 },
          py: compact ? 2 : 3,
        }}
      >
        {loadingConversation ? (
          <Stack
            alignItems="center"
            justifyContent="center"
            spacing={1.5}
            sx={{ py: 8 }}
          >
            <CircularProgress size={28} />
            <Typography variant="body2" color="text.secondary">
              Cargando conversación...
            </Typography>
          </Stack>
        ) : messages.length === 0 ? (
          <Stack
            spacing={compact ? 2 : 3}
            alignItems="center"
            justifyContent="center"
            sx={{
              minHeight: "100%",
              maxWidth: 880,
              mx: "auto",
              py: compact ? 2 : 4,
            }}
          >
            <Avatar
              sx={{
                width: compact ? 52 : 64,
                height: compact ? 52 : 64,
                bgcolor: tint(0.16),
                color: "primary.main",
              }}
            >
              <AutoAwesomeIcon fontSize={compact ? "medium" : "large"} />
            </Avatar>

            <Box sx={{ textAlign: "center" }}>
              <Typography
                variant={compact ? "subtitle1" : "h5"}
                fontWeight={800}
                color="text.primary"
              >
                Copiloto de Inteligencia Comercial
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5, maxWidth: 620, mx: "auto" }}
              >
                Consulta o escucha con voz natural reportes de visitas, flotas,
                historial de ventas, capacitaciones, contactos, acuerdos e
                indicadores exportables a Excel.
              </Typography>
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: compact
                  ? "1fr"
                  : { xs: "1fr", sm: "1fr 1fr" },
                gap: 1.5,
                width: "100%",
              }}
            >
              {SUGGESTED_PROMPTS.map((item) => (
                <Paper
                  key={item.title}
                  elevation={0}
                  onClick={() => handleSend(item.prompt)}
                  sx={{
                    p: compact ? 1.5 : 2.25,
                    borderRadius: 2.5,
                    cursor: "pointer",
                    backgroundColor: surfaceElevated,
                    border: `1px solid ${subtleBorder}`,
                    transition: "all 0.16s ease",
                    "&:hover": {
                      borderColor: "primary.main",
                      transform: "translateY(-2px)",
                    },
                  }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={1}
                    sx={{ mb: 0.6 }}
                  >
                    <Typography
                      variant="subtitle2"
                      fontWeight={700}
                      color="text.primary"
                    >
                      {item.title}
                    </Typography>
                    <Chip
                      label={item.badge}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: "0.66rem",
                        fontWeight: 700,
                        bgcolor: tint(0.12),
                        color: "primary.main",
                      }}
                    />
                  </Stack>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                      lineHeight: 1.45,
                    }}
                  >
                    {item.prompt}
                  </Typography>
                </Paper>
              ))}
            </Box>
          </Stack>
        ) : (
          <Stack
            spacing={2.5}
            sx={{ maxWidth: compact ? "100%" : 1240, mx: "auto" }}
          >
            {messages.map((msg, msgIndex) => {
              const isUser = msg.role === "user";
              const citations = Array.isArray(msg.citations)
                ? msg.citations
                : [];
              const toolsUsed = Array.isArray(msg.tools_used)
                ? msg.tools_used
                : [];
              const proposedActions = Array.isArray(msg.proposed_actions)
                ? msg.proposed_actions
                : [];
              const isLastAssistant =
                !isUser && msgIndex === messages.length - 1;
              const isCopied = copiedMsgId === msg.id;
              const currentRating = feedbackByMsg[msg.id] || null;

              return (
                <Stack
                  key={msg.id}
                  direction="row"
                  spacing={1.5}
                  justifyContent={isUser ? "flex-end" : "flex-start"}
                  alignItems="flex-start"
                >
                  {!isUser && (
                    <Avatar
                      sx={{
                        width: 34,
                        height: 34,
                        mt: 0.25,
                        bgcolor: tint(0.16),
                        color: "primary.main",
                        flexShrink: 0,
                      }}
                    >
                      <AutoAwesomeIcon sx={{ fontSize: 18 }} />
                    </Avatar>
                  )}

                  <Box
                    sx={{
                      width: isUser ? "auto" : "100%",
                      maxWidth: isUser
                        ? { xs: "86%", md: "72%" }
                        : compact
                          ? "92%"
                          : "95%",
                      minWidth: 0,
                    }}
                  >
                    {/* Cabecera del asistente: herramientas usadas + botón copiar */}
                    {!isUser && (
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={1}
                        sx={{ mb: 0.65 }}
                      >
                        <Stack
                          direction="row"
                          spacing={0.75}
                          flexWrap="wrap"
                          useFlexGap
                        >
                          {toolsUsed.map((toolLabel) => (
                            <Chip
                              key={toolLabel}
                              icon={
                                <StorageRoundedIcon sx={{ fontSize: 13 }} />
                              }
                              label={toolLabel}
                              size="small"
                              variant="outlined"
                              sx={{
                                height: 22,
                                fontSize: "0.7rem",
                                fontWeight: 600,
                                borderColor: subtleBorder,
                                color: "text.secondary",
                              }}
                            />
                          ))}
                        </Stack>

                        <Stack direction="row" spacing={0.35} alignItems="center" sx={{ flexShrink: 0 }}>
                          <Tooltip
                            title={
                              speakingMessageId === msg.id
                                ? "Detener lectura en voz"
                                : loadingSpeechMessageId === msg.id
                                  ? "Generando voz neuronal..."
                                  : `Escuchar con voz humanoide (${shortVoiceName})`
                            }
                          >
                            <Button
                              size="small"
                              variant={
                                speakingMessageId === msg.id ? "contained" : "text"
                              }
                              color={
                                speakingMessageId === msg.id ? "primary" : "inherit"
                              }
                              onClick={() => speakMessage(msg)}
                              startIcon={
                                loadingSpeechMessageId === msg.id ? (
                                  <CircularProgress size={12} color="inherit" />
                                ) : speakingMessageId === msg.id ? (
                                  <GraphicEqRoundedIcon sx={{ fontSize: 14 }} />
                                ) : (
                                  <VolumeUpRoundedIcon sx={{ fontSize: 15 }} />
                                )
                              }
                              sx={{
                                py: 0.15,
                                px: 0.95,
                                minWidth: 0,
                                borderRadius: 1.5,
                                fontSize: "0.72rem",
                                textTransform: "none",
                                fontWeight: 700,
                                color:
                                  speakingMessageId === msg.id
                                    ? "primary.contrastText"
                                    : "primary.main",
                              }}
                            >
                              {loadingSpeechMessageId === msg.id
                                ? "Voz..."
                                : speakingMessageId === msg.id
                                  ? "Detener"
                                  : "Escuchar"}
                            </Button>
                          </Tooltip>

                          {activeConversationId && typeof msg.id === "number" && (
                            <Tooltip title="Volver a generar esta respuesta con datos actualizados">
                              <span>
                                <Button
                                  size="small"
                                  variant="text"
                                  disabled={sending}
                                  onClick={() =>
                                    regenerateLastResponse(msg.id, {
                                      pageContext,
                                    })
                                  }
                                  startIcon={
                                    <AutorenewRoundedIcon
                                      sx={{ fontSize: 14 }}
                                    />
                                  }
                                  sx={{
                                    py: 0.15,
                                    px: 0.85,
                                    minWidth: 0,
                                    fontSize: "0.72rem",
                                    textTransform: "none",
                                    fontWeight: 600,
                                    color: "text.secondary",
                                  }}
                                >
                                  Regenerar
                                </Button>
                              </span>
                            </Tooltip>
                          )}

                          <Tooltip
                            title={
                              isCopied
                                ? "Respuesta copiada"
                                : "Copiar texto de la respuesta"
                            }
                          >
                            <Button
                              size="small"
                              variant="text"
                              onClick={() =>
                                handleCopyMessage(msg.id, msg.content)
                              }
                              startIcon={
                                isCopied ? (
                                  <CheckRoundedIcon sx={{ fontSize: 14 }} />
                                ) : (
                                  <ContentCopyRoundedIcon sx={{ fontSize: 14 }} />
                                )
                              }
                              sx={{
                                py: 0.15,
                                px: 0.9,
                                minWidth: 0,
                                fontSize: "0.72rem",
                                textTransform: "none",
                                fontWeight: 600,
                                color: isCopied
                                  ? "success.main"
                                  : "text.secondary",
                                flexShrink: 0,
                              }}
                            >
                              {isCopied ? "Copiado" : "Copiar"}
                            </Button>
                          </Tooltip>
                        </Stack>
                      </Stack>
                    )}

                    {isUser && editingMsgId === msg.id ? (
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1.5,
                          borderRadius: 2.5,
                          minWidth: { xs: 250, sm: 380 },
                          backgroundColor: surfaceElevated,
                          border: "1.5px solid",
                          borderColor: "primary.main",
                        }}
                      >
                        <TextField
                          fullWidth
                          multiline
                          minRows={2}
                          maxRows={6}
                          size="small"
                          autoFocus
                          value={editingDraft}
                          onChange={(e) => setEditingDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") {
                              e.preventDefault();
                              handleCancelEditMessage();
                            } else if (
                              e.key === "Enter" &&
                              (e.ctrlKey || e.metaKey)
                            ) {
                              e.preventDefault();
                              handleSaveEditMessage(msg.id);
                            }
                          }}
                          sx={{
                            mb: 1,
                            "& .MuiOutlinedInput-root": {
                              borderRadius: 2,
                              backgroundColor: surface,
                              fontSize: "0.86rem",
                            },
                          }}
                        />
                        <Stack
                          direction="row"
                          spacing={1}
                          justifyContent="flex-end"
                          alignItems="center"
                        >
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ mr: "auto", display: { xs: "none", sm: "block" } }}
                          >
                            Ctrl + Enter para guardar
                          </Typography>
                          <Button
                            size="small"
                            color="inherit"
                            onClick={handleCancelEditMessage}
                            sx={{
                              textTransform: "none",
                              fontWeight: 600,
                              fontSize: "0.75rem",
                            }}
                          >
                            Cancelar
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            disabled={!editingDraft.trim() || sending}
                            onClick={() => handleSaveEditMessage(msg.id)}
                            sx={{
                              borderRadius: 1.75,
                              textTransform: "none",
                              fontWeight: 700,
                              fontSize: "0.75rem",
                            }}
                          >
                            Guardar y consultar
                          </Button>
                        </Stack>
                      </Paper>
                    ) : (
                      <>
                        <Paper
                          elevation={0}
                          sx={{
                            px: isUser ? 2 : { xs: 2, sm: 2.75 },
                            py: isUser ? 1.35 : 2,
                            borderRadius: isUser
                              ? "16px 16px 4px 16px"
                              : "16px 16px 16px 4px",
                            backgroundColor: isUser
                              ? "primary.main"
                              : surfaceElevated,
                            color: isUser
                              ? "primary.contrastText"
                              : "text.primary",
                            border: isUser
                              ? "none"
                              : `1px solid ${subtleBorder}`,
                          }}
                        >
                          {isUser ? (
                            <Typography
                              variant="body2"
                              sx={{ whiteSpace: "pre-wrap", lineHeight: 1.55 }}
                            >
                              {msg.content}
                            </Typography>
                          ) : (
                            <MarkdownContent
                              content={msg.content}
                              onOpenVisit={handleOpenVisit}
                            />
                          )}
                        </Paper>

                        {/* Acciones debajo del mensaje enviado por el usuario: Editar + Copiar */}
                        {isUser && (
                          <Stack
                            direction="row"
                            spacing={0.5}
                            justifyContent="flex-end"
                            sx={{ mt: 0.35 }}
                          >
                            {activeConversationId &&
                              typeof msg.id === "number" && (
                                <Tooltip title="Editar este mensaje y regenerar respuesta">
                                  <span>
                                    <Button
                                      size="small"
                                      variant="text"
                                      disabled={sending}
                                      onClick={() =>
                                        handleStartEditMessage(msg)
                                      }
                                      startIcon={
                                        <EditOutlinedIcon
                                          sx={{ fontSize: 13 }}
                                        />
                                      }
                                      sx={{
                                        py: 0.1,
                                        px: 0.75,
                                        minWidth: 0,
                                        fontSize: "0.7rem",
                                        textTransform: "none",
                                        fontWeight: 600,
                                        color: "text.secondary",
                                      }}
                                    >
                                      Editar
                                    </Button>
                                  </span>
                                </Tooltip>
                              )}

                            <Tooltip
                              title={
                                isCopied ? "Mensaje copiado" : "Copiar mensaje"
                              }
                            >
                              <Button
                                size="small"
                                variant="text"
                                onClick={() =>
                                  handleCopyMessage(
                                    msg.id,
                                    stripAttachmentBadgeFromUserContent(
                                      msg.content
                                    )
                                  )
                                }
                                startIcon={
                                  isCopied ? (
                                    <CheckRoundedIcon sx={{ fontSize: 13 }} />
                                  ) : (
                                    <ContentCopyRoundedIcon
                                      sx={{ fontSize: 13 }}
                                    />
                                  )
                                }
                                sx={{
                                  py: 0.1,
                                  px: 0.75,
                                  minWidth: 0,
                                  fontSize: "0.7rem",
                                  textTransform: "none",
                                  fontWeight: 600,
                                  color: isCopied
                                    ? "success.main"
                                    : "text.secondary",
                                }}
                              >
                                {isCopied ? "Copiado" : "Copiar"}
                              </Button>
                            </Tooltip>
                          </Stack>
                        )}
                      </>
                    )}

                    {/* Tarjetas interactivas de confirmación para acciones sobre acuerdos */}
                    {!isUser &&
                      proposedActions.length > 0 &&
                      proposedActions.map((proposal) => (
                        <AgreementActionCard
                          key={proposal.proposal_id || proposal.agreement_id}
                          proposal={proposal}
                          onExecute={executeAgreementAction}
                        />
                      ))}

                    {/* Citas clickeables hacia los reportes fuente + Descarga directa de PDF oficial */}
                    {!isUser && citations.length > 0 && (
                      <Box sx={{ mt: 1 }}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          fontWeight={700}
                          sx={{ display: "block", mb: 0.5 }}
                        >
                          Fuentes consultadas ({citations.length}):
                        </Typography>
                        <Stack
                          direction="row"
                          spacing={0.75}
                          flexWrap="wrap"
                          useFlexGap
                        >
                          {citations.map((cit) => (
                            <Stack
                              key={`${cit.type}-${cit.visit_report_id}`}
                              direction="row"
                              spacing={0.35}
                              alignItems="center"
                            >
                              <Tooltip
                                title={cit.subtitle || "Abrir detalle de visita"}
                              >
                                <Chip
                                  size="small"
                                  clickable
                                  onClick={() => handleOpenRoute(cit.route)}
                                  label={cit.label}
                                  deleteIcon={
                                    <LaunchRoundedIcon sx={{ fontSize: 14 }} />
                                  }
                                  onDelete={() => handleOpenRoute(cit.route)}
                                  sx={{
                                    fontWeight: 600,
                                    fontSize: "0.73rem",
                                    backgroundColor: isDark
                                      ? "rgba(56, 189, 248, 0.12)"
                                      : "rgba(2, 132, 199, 0.08)",
                                    border: `1px solid ${subtleBorder}`,
                                  }}
                                />
                              </Tooltip>
                              {cit.visit_report_id > 0 && (
                                <Tooltip
                                  title={`Descargar PDF oficial de Visita #${cit.visit_report_id}`}
                                >
                                  <span>
                                    <IconButton
                                      size="small"
                                      disabled={
                                        downloadingPdfId === cit.visit_report_id
                                      }
                                      onClick={() =>
                                        handleDownloadCitedPdf(
                                          cit.visit_report_id
                                        )
                                      }
                                      sx={{
                                        p: 0.4,
                                        border: `1px solid ${subtleBorder}`,
                                        borderRadius: 1.5,
                                      }}
                                    >
                                      {downloadingPdfId ===
                                      cit.visit_report_id ? (
                                        <CircularProgress size={13} />
                                      ) : (
                                        <PictureAsPdfOutlinedIcon
                                          sx={{
                                            fontSize: 14,
                                            color: "error.main",
                                          }}
                                        />
                                      )}
                                    </IconButton>
                                  </span>
                                </Tooltip>
                              )}
                            </Stack>
                          ))}
                        </Stack>
                      </Box>
                    )}

                    {/* Calificación rápida de calidad RAG (👍 / 👎) */}
                    {!isUser && typeof msg.id === "number" && (
                      <Stack
                        direction="row"
                        spacing={0.4}
                        alignItems="center"
                        sx={{ mt: 0.75 }}
                      >
                        <Typography
                          variant="caption"
                          color="text.disabled"
                          sx={{ fontSize: "0.69rem", mr: 0.3 }}
                        >
                          ¿Fue útil?
                        </Typography>
                        <Tooltip title="Respuesta útil y precisa">
                          <IconButton
                            size="small"
                            color={currentRating === "up" ? "success" : "default"}
                            onClick={() => handleRateMessage(msg.id, "up")}
                            sx={{ p: 0.35 }}
                          >
                            <ThumbUpOffAltRoundedIcon sx={{ fontSize: 14 }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Reportar respuesta mejorable">
                          <IconButton
                            size="small"
                            color={
                              currentRating === "down" ? "warning" : "default"
                            }
                            onClick={() => handleRateMessage(msg.id, "down")}
                            sx={{ p: 0.35 }}
                          >
                            <ThumbDownOffAltRoundedIcon sx={{ fontSize: 14 }} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    )}

                    {/* Sugerencias dinámicas de seguimiento (1 clic) */}
                    {isLastAssistant &&
                      !sending &&
                      latestSuggestions.length > 0 && (
                        <Box sx={{ mt: 1.5 }}>
                          <Stack
                            direction="row"
                            spacing={0.6}
                            alignItems="center"
                            sx={{ mb: 0.6 }}
                          >
                            <TipsAndUpdatesOutlinedIcon
                              sx={{ fontSize: 14, color: "primary.main" }}
                            />
                            <Typography
                              variant="caption"
                              fontWeight={700}
                              color="text.secondary"
                            >
                              Continuar análisis:
                            </Typography>
                          </Stack>
                          <Stack
                            direction="row"
                            spacing={0.85}
                            flexWrap="wrap"
                            useFlexGap
                          >
                            {latestSuggestions.map((sug) => (
                              <Chip
                                key={sug}
                                label={sug}
                                size="small"
                                clickable
                                variant="outlined"
                                color="primary"
                                onClick={() => handleSend(sug)}
                                sx={{
                                  fontWeight: 600,
                                  fontSize: "0.75rem",
                                  height: "auto",
                                  py: 0.45,
                                  "& .MuiChip-label": {
                                    whiteSpace: "normal",
                                  },
                                }}
                              />
                            ))}
                          </Stack>
                        </Box>
                      )}
                  </Box>

                  {isUser && (
                    <Avatar
                      sx={{
                        width: 34,
                        height: 34,
                        mt: 0.25,
                        bgcolor: isDark
                          ? "rgba(148, 163, 184, 0.2)"
                          : "rgba(15, 23, 42, 0.08)",
                        color: "text.primary",
                        flexShrink: 0,
                      }}
                    >
                      <PersonIcon sx={{ fontSize: 18 }} />
                    </Avatar>
                  )}
                </Stack>
              );
            })}

            {sending && (
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Avatar
                  sx={{
                    width: 34,
                    height: 34,
                    bgcolor: tint(0.16),
                    color: "primary.main",
                  }}
                >
                  <AutoAwesomeIcon sx={{ fontSize: 18 }} />
                </Avatar>
                <Paper
                  elevation={0}
                  sx={{
                    px: 2,
                    py: 1.25,
                    borderRadius: "16px 16px 16px 4px",
                    backgroundColor: surfaceElevated,
                    border: `1px solid ${subtleBorder}`,
                    display: "flex",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 1.25,
                  }}
                >
                  <CircularProgress size={16} />
                  <Typography variant="body2" color="text.secondary">
                    {getLoadingStageLabel(elapsedQuerySeconds)}{" "}
                    <Box
                      component="span"
                      sx={{ fontWeight: 700, color: "text.primary" }}
                    >
                      ({elapsedQuerySeconds}s)
                    </Box>
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    onClick={cancelPendingQuery}
                    startIcon={<StopRoundedIcon sx={{ fontSize: 14 }} />}
                    sx={{
                      py: 0.2,
                      px: 1.1,
                      borderRadius: 1.5,
                      fontSize: "0.73rem",
                      textTransform: "none",
                      fontWeight: 700,
                    }}
                  >
                    Pausar consulta
                  </Button>
                </Paper>
              </Stack>
            )}

            <div ref={scrollEndRef} />
          </Stack>
        )}
      </Box>

      {/* Barra inferior: Atajos rápidos + Caja de entrada */}
      <Box
        sx={{
          px: compact ? 2 : { xs: 2, md: 3.5 },
          pt: 1.1,
          pb: 1.65,
          borderTop: `1px solid ${subtleBorder}`,
          backgroundColor: surfaceElevated,
        }}
      >
        <Box sx={{ maxWidth: compact ? "100%" : 1240, mx: "auto" }}>
          {/* Atajos de consulta rápida */}
          <Stack
            direction="row"
            spacing={0.75}
            sx={{
              mb: 1,
              overflowX: "auto",
              pb: 0.25,
              "&::-webkit-scrollbar": { height: 4 },
            }}
          >
            {QUICK_ACTIONS.map((action) => (
              <Chip
                key={action.label}
                icon={action.icon}
                label={action.label}
                size="small"
                clickable
                disabled={sending}
                onClick={() => handleQuickAction(action)}
                sx={{
                  flexShrink: 0,
                  fontWeight: 600,
                  fontSize: "0.73rem",
                  backgroundColor: surface,
                  border: `1px solid ${subtleBorder}`,
                  "&:hover": {
                    borderColor: "primary.main",
                  },
                }}
              />
            ))}
          </Stack>

          {(isRecording || transcribingAudio) && (
            <Paper
              elevation={0}
              sx={{
                mb: 1,
                px: 1.5,
                py: 0.75,
                borderRadius: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1,
                backgroundColor: isDark
                  ? "rgba(239, 68, 68, 0.14)"
                  : "rgba(239, 68, 68, 0.08)",
                border: "1px solid rgba(239, 68, 68, 0.35)",
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                {transcribingAudio ? (
                  <CircularProgress size={14} color="error" />
                ) : (
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      bgcolor: "error.main",
                      animation: `${micRing} 1.3s infinite`,
                    }}
                  />
                )}
                <Typography
                  variant="caption"
                  fontWeight={700}
                  color="error.main"
                >
                  {transcribingAudio
                    ? "Transcribiendo tu voz con Gemini 3.5..."
                    : `Escuchando (${formatDuration(recordingSeconds)}) · Toca Enviar voz al terminar`}
                </Typography>
              </Stack>

              {isRecording && (
                <Stack direction="row" spacing={0.75}>
                  <Button
                    size="small"
                    color="inherit"
                    onClick={handleCancelRecording}
                    sx={{
                      py: 0.15,
                      px: 0.9,
                      minWidth: 0,
                      fontSize: "0.72rem",
                      textTransform: "none",
                      fontWeight: 600,
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    color="error"
                    onClick={handleToggleMicrophone}
                    startIcon={<SendRoundedIcon sx={{ fontSize: 13 }} />}
                    sx={{
                      py: 0.2,
                      px: 1.1,
                      minWidth: 0,
                      borderRadius: 1.5,
                      fontSize: "0.72rem",
                      textTransform: "none",
                      fontWeight: 700,
                    }}
                  >
                    Enviar voz
                  </Button>
                </Stack>
              )}
            </Paper>
          )}

          {/* Archivos adjuntos por el usuario listos para enviar */}
          {(pendingAttachments.length > 0 || parsingFiles) && (
            <Stack
              direction="row"
              spacing={0.75}
              flexWrap="wrap"
              useFlexGap
              sx={{ mb: 0.9 }}
            >
              {pendingAttachments.map((att) => (
                <Chip
                  key={att.id}
                  size="small"
                  color="primary"
                  variant="outlined"
                  icon={<InsertDriveFileOutlinedIcon sx={{ fontSize: 14 }} />}
                  label={`${att.name} (${att.badge})`}
                  onDelete={() =>
                    setPendingAttachments((prev) =>
                      prev.filter((item) => item.id !== att.id)
                    )
                  }
                  sx={{ fontWeight: 600, fontSize: "0.73rem" }}
                />
              ))}
              {parsingFiles && (
                <Chip
                  size="small"
                  icon={<CircularProgress size={12} />}
                  label="Leyendo archivo..."
                  sx={{ fontSize: "0.72rem" }}
                />
              )}
            </Stack>
          )}

          <input
            ref={fileInputRef}
            type="file"
            hidden
            multiple
            accept=".xlsx,.xls,.csv,.txt,.md,.json,.pdf,image/*"
            onChange={handleFileChange}
          />

          <TextField
            inputRef={inputRef}
            fullWidth
            multiline
            maxRows={4}
            size="small"
            placeholder="Escribe, adjunta un Excel/PDF/imagen o toca el micrófono para hablar con el asistente..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={transcribingAudio}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 2.5,
                backgroundColor: surface,
              },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Tooltip title="Adjuntar archivo de datos (Excel .xlsx/.csv, PDF, Imagen o Texto) para que el asistente lo lea">
                      <span>
                        <IconButton
                          size="small"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={sending || isRecording || parsingFiles}
                        >
                          <AttachFileRoundedIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <Stack direction="row" spacing={0.35} alignItems="center">
                      {sending ? (
                        <Tooltip title="Pausar / Detener consulta en curso (Esc)">
                          <IconButton
                            color="error"
                            onClick={cancelPendingQuery}
                            size="small"
                            sx={{
                              bgcolor: "rgba(239, 68, 68, 0.12)",
                            }}
                          >
                            <StopRoundedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      ) : (
                        <>
                          <Tooltip
                            title={
                              isRecording
                                ? "Detener y enviar consulta por voz"
                                : "Hablar con el asistente (el asistente responderá en voz alta)"
                            }
                          >
                            <span>
                              <IconButton
                                color={isRecording ? "error" : "default"}
                                onClick={handleToggleMicrophone}
                                disabled={transcribingAudio}
                                size="small"
                                sx={
                                  isRecording
                                    ? {
                                        bgcolor: "rgba(239, 68, 68, 0.14)",
                                        animation: `${micRing} 1.3s infinite`,
                                      }
                                    : undefined
                                }
                              >
                                {isRecording ? (
                                  <StopRoundedIcon fontSize="small" />
                                ) : (
                                  <MicNoneRoundedIcon fontSize="small" />
                                )}
                              </IconButton>
                            </span>
                          </Tooltip>

                          <Tooltip title="Enviar consulta (Enter)">
                            <span>
                              <IconButton
                                color="primary"
                                onClick={() => handleSend()}
                                disabled={
                                  (!input.trim() &&
                                    pendingAttachments.length === 0) ||
                                  isRecording ||
                                  transcribingAudio ||
                                  parsingFiles
                                }
                                size="small"
                              >
                                <SendRoundedIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </>
                      )}
                    </Stack>
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>
      </Box>
    </Box>
  );
}
