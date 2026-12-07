import React, { useContext, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  Divider,
  Fade,
  Grid,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import BusinessIcon from "@mui/icons-material/Business";
import PersonIcon from "@mui/icons-material/Person";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import AssignmentIcon from "@mui/icons-material/Assignment";
import GroupsIcon from "@mui/icons-material/Groups";
import HandshakeIcon from "@mui/icons-material/Handshake";
import SchoolIcon from "@mui/icons-material/School";
import PhotoLibraryIcon from "@mui/icons-material/PhotoLibrary";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import LocalShippingRoundedIcon from "@mui/icons-material/LocalShippingRounded";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import PriorityHighIcon from "@mui/icons-material/PriorityHigh";
import CancelIcon from "@mui/icons-material/Cancel";
import EventRepeatIcon from "@mui/icons-material/EventRepeat";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import DescriptionIcon from "@mui/icons-material/Description";
import TableChartIcon from "@mui/icons-material/TableChart";
import SlideshowIcon from "@mui/icons-material/Slideshow";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import EditIcon from "@mui/icons-material/Edit";
import BarChartIcon from "@mui/icons-material/BarChart";
import FlagIcon from "@mui/icons-material/Flag";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import StorefrontIcon from "@mui/icons-material/Storefront";

import Layout from "../../Components/Layout/Layout";
import VisitasContext from "../../Context/Visitas/VisitasContext";
import useThemeTokens from "../../Utils/useThemeTokens";
import { getClientesVisitados, getDiasVisita } from "../../Utils/visitasMetrics";

const getExtension = (filename = "") =>
  filename.split(".").pop()?.toLowerCase() || "";

const isImageFile = (filename = "", mimeType = "") => {
  if (mimeType && mimeType.startsWith("image/")) {
    return true;
  }
  const extension = getExtension(filename);
  return [
    "jpg",
    "jpeg",
    "png",
    "gif",
    "webp",
    "bmp",
    "svg",
    "heic",
    "heif",
  ].includes(extension);
};

const getFileTypeInfo = (filename = "") => {
  const extension = getExtension(filename);
  if (extension === "pdf") {
    return { icon: PictureAsPdfIcon, color: "#EF4444", label: "PDF" };
  }
  if (["doc", "docx"].includes(extension)) {
    return { icon: DescriptionIcon, color: "#3B82F6", label: "Word" };
  }
  if (["xls", "xlsx", "csv"].includes(extension)) {
    return { icon: TableChartIcon, color: "#22C55E", label: "Excel" };
  }
  if (["ppt", "pptx"].includes(extension)) {
    return { icon: SlideshowIcon, color: "#F97316", label: "PowerPoint" };
  }
  return {
    icon: InsertDriveFileIcon,
    color: "text.secondary",
    label: "Archivo",
  };
};

const TIPO_VISITA_CATALOG = [
  { id: "presentacion_comercial", nombre: "Presentación comercial" },
  { id: "capacitacion_operativa", nombre: "Capacitación operativa" },
  { id: "capacitacion_producto", nombre: "Capacitación producto" },
  { id: "acompanamiento_comercial", nombre: "Acompañamiento comercial" },
  { id: "operativa", nombre: "Operativa" },
  { id: "capacitacion", nombre: "Capacitación" },
  { id: "otro", nombre: "Otro" },
];

const EVENTOS_CATALOG = [
  { id: "china", nombre: "China" },
  { id: "torneo_golf", nombre: "Torneo Golf" },
  { id: "f1", nombre: "F1" },
  { id: "expo_transporte", nombre: "Expo Transporte" },
  { id: "super_copa", nombre: "Super Copa" },
  { id: "cuernos_chuecos", nombre: "Cuernos Chuecos" },
];

const FINANCIAMIENTOS_CATALOG = [
  { id: "credito_casa", nombre: "Crédito Casa" },
  { id: "arrendamiento", nombre: "Arrendamiento" },
  { id: "contado", nombre: "Contado" },
  { id: "otro", nombre: "Otro" },
];

const TIPOS_CAPACITACION_CATALOG = [
  { id: "tecnica", nombre: "Técnica" },
  { id: "comercial", nombre: "Comercial" },
  { id: "operativa", nombre: "Operativa" },
];

const TEMAS_CATALOG = [
  { id: "back_order", nombre: "Back Order" },
  { id: "bonos", nombre: "Bonos" },
  { id: "estado_cuenta", nombre: "Estado de cuenta" },
  { id: "estrategia_marketing", nombre: "Estrategia Marketing" },
  { id: "facturacion", nombre: "Facturación" },
  { id: "fuerza_ventas", nombre: "Fuerza de ventas" },
  { id: "inventario_facturado", nombre: "Inventario Facturado" },
  { id: "inventario_fisico", nombre: "Inventario Físico" },
  { id: "notas_credito", nombre: "Notas de crédito" },
  { id: "pedidos_nuevos", nombre: "Pedidos nuevos" },
  { id: "plan_comercial", nombre: "Plan Comercial" },
  { id: "plan_piso", nombre: "Plan Piso" },
  { id: "posventa", nombre: "Posventa" },
  { id: "programacion_citas", nombre: "Programación de citas" },
  { id: "prospeccion_leads", nombre: "Prospección / Leads" },
  { id: "retail", nombre: "Retail" },
];

const findCatalogLabel = (list, value) =>
  list.find((item) => item.id === value)?.nombre || value || "—";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

const formatDate = (date) => {
  if (!date) return "—";
  const value = String(date).substring(0, 10);
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return date;
  return `${day}/${month}/${year}`;
};

const getEstadoChipInfo = (acuerdo) => {
  if (acuerdo.status === 2) {
    return {
      label: "Completado",
      color: "success",
      icon: <CheckCircleIcon sx={{ fontSize: 16 }} />,
    };
  }
  if (acuerdo.status === 3) {
    return {
      label: "Cancelado",
      color: "default",
      icon: <CancelIcon sx={{ fontSize: 16 }} />,
    };
  }
  if (acuerdo.esta_vencido) {
    return {
      label: "Vencido",
      color: "error",
      icon: <ErrorOutlineIcon sx={{ fontSize: 16 }} />,
    };
  }
  return {
    label: "Pendiente",
    color: "warning",
    icon: <PriorityHighIcon sx={{ fontSize: 16 }} />,
  };
};

function SummaryTile({ icon, label, value, helper, color, surface, border }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        height: "100%",
        borderRadius: 2.5,
        backgroundColor: surface,
        border: `1px solid ${border}`,
        borderLeft: `4px solid ${color}`,
        display: "flex",
        alignItems: "center",
        gap: 1.75,
      }}
    >
      <Avatar
        variant="rounded"
        sx={{
          width: 42,
          height: 42,
          borderRadius: 2,
          bgcolor: `${color}1F`,
          color,
          flexShrink: 0,
        }}
      >
        {icon}
      </Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            fontSize: 10.5,
            display: "block",
          }}
        >
          {label}
        </Typography>
        <Typography
          variant="subtitle1"
          fontWeight={700}
          color="text.primary"
          noWrap
          title={typeof value === "string" ? value : undefined}
        >
          {value}
        </Typography>
        {helper && (
          <Typography
            variant="caption"
            color="text.secondary"
            noWrap
            sx={{ display: "block" }}
          >
            {helper}
          </Typography>
        )}
      </Box>
    </Paper>
  );
}

function SectionCard({ title, badge, icon, accent, surface, border, children }) {
  return (
    <Paper
      elevation={0}
      sx={{
        mb: 2.5,
        borderRadius: 3,
        backgroundColor: surface,
        border: `1px solid ${border}`,
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          px: { xs: 2.25, sm: 3 },
          py: 1.75,
          borderBottom: `1px solid ${border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Avatar
            variant="rounded"
            sx={{
              width: 34,
              height: 34,
              borderRadius: 1.5,
              bgcolor: `${accent}1F`,
              color: accent,
            }}
          >
            {icon}
          </Avatar>
          <Typography
            variant="subtitle1"
            fontWeight={700}
            color="text.primary"
            sx={{ letterSpacing: "-0.01em" }}
          >
            {title}
          </Typography>
        </Stack>
        {badge !== undefined && badge !== null && (
          <Chip
            size="small"
            label={badge}
            sx={{
              fontWeight: 700,
              bgcolor: `${accent}1A`,
              color: accent,
              border: `1px solid ${accent}38`,
            }}
          />
        )}
      </Box>
      <Box sx={{ p: { xs: 2.25, sm: 3 } }}>{children}</Box>
    </Paper>
  );
}

function InnerCard({ children, surfaceElevated, border, sx = {} }) {
  return (
    <Paper
      elevation={0}
      sx={{
        height: "100%",
        borderRadius: 2.25,
        border: `1px solid ${border}`,
        backgroundColor: surfaceElevated,
        p: 2,
        ...sx,
      }}
    >
      {children}
    </Paper>
  );
}

function InfoItem({ label, value, xs = 12, sm = 6, md = 3 }) {
  const hasValue = value !== null && value !== undefined && value !== "";
  return (
    <Grid size={{ xs, sm, md }}>
      <Typography
        variant="caption"
        display="block"
        color="text.secondary"
        sx={{
          mb: 0.4,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          fontSize: 10.5,
        }}
      >
        {label}
      </Typography>
      <Typography
        variant="body1"
        fontWeight={600}
        color={hasValue ? "text.primary" : "text.disabled"}
        sx={{ wordBreak: "break-word" }}
      >
        {hasValue ? value : "Sin dato"}
      </Typography>
    </Grid>
  );
}

function DataRow({ label, value }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2} sx={{ py: 0.25 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={600} color="text.primary">
        {value ?? "—"}
      </Typography>
    </Stack>
  );
}

function DetalleVisitasContent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const role_id = localStorage.getItem("role_id");
  const { visita, GetVisita, descargarPDF, loadingPdfIds } =
    useContext(VisitasContext);
  const { p, isDark, surface, surfaceElevated, subtleBorder } = useThemeTokens();

  const [lightbox, setLightbox] = useState(null);
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    setLogoError(false);
    if (id) {
      GetVisita(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const accents = {
    clienteDirecto: isDark ? "#60A5FA" : "#2563EB",
    distribuidor: isDark ? "#A78BFA" : "#7C3AED",
    acuerdos: isDark ? "#FBBF24" : "#D97706",
    capacitacion: isDark ? "#34D399" : "#0D9488",
    evidencias: isDark ? "#94A3B8" : "#475569",
    general: isDark ? "#38BDF8" : "#0284C7",
  };

  const isLoading = !visita || String(visita.id) !== String(id);

  if (isLoading) {
    return (
      <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, maxWidth: 1280, width: "100%", mx: "auto" }}>
        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 3,
            borderRadius: 3,
            backgroundColor: surface,
            border: `1px solid ${subtleBorder}`,
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Skeleton variant="rounded" width={48} height={48} />
            <Box sx={{ flex: 1 }}>
              <Skeleton variant="text" width="40%" height={34} />
              <Skeleton variant="text" width="25%" height={22} />
            </Box>
          </Stack>
        </Paper>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {[0, 1, 2, 3].map((k) => (
            <Grid key={k} size={{ xs: 12, sm: 6, lg: 3 }}>
              <Skeleton variant="rounded" height={86} sx={{ borderRadius: 2.5 }} />
            </Grid>
          ))}
        </Grid>
        {[0, 1].map((i) => (
          <Paper
            key={i}
            elevation={0}
            sx={{
              p: 3,
              mb: 2.5,
              borderRadius: 3,
              backgroundColor: surface,
              border: `1px solid ${subtleBorder}`,
            }}
          >
            <Skeleton variant="text" width={200} height={30} sx={{ mb: 2 }} />
            <Grid container spacing={3}>
              {[0, 1, 2, 3].map((j) => (
                <Grid size={{ xs: 12, sm: 6, md: 3 }} key={j}>
                  <Skeleton variant="text" width="55%" />
                  <Skeleton variant="text" width="85%" height={28} />
                </Grid>
              ))}
            </Grid>
          </Paper>
        ))}
      </Box>
    );
  }

  const esClienteDirecto = visita.visit_type === "cliente_directo";
  const datosCliente = visita.client_visit;
  const datosDistribuidor = visita.distributor_visit;
  const categoriaLabel = esClienteDirecto ? "Cliente directo" : "Distribuidor";
  const accentPrincipal = esClienteDirecto
    ? accents.clienteDirecto
    : accents.distribuidor;

  const nombrePrincipal = esClienteDirecto
    ? datosCliente?.razon_social || "Visita a cliente directo"
    : datosDistribuidor?.distribuidor || "Visita a distribuidor";

  const diasEnCampo = getDiasVisita(visita);
  const clientesVisitados = getClientesVisitados({
    ...visita,
    distributor_visit: datosDistribuidor,
  });
  const acuerdosList = visita.followup_agreements ?? [];
  const acuerdosPendientes = acuerdosList.filter(
    (a) => a.status !== 2 && a.status !== 3,
  ).length;
  const descargandoPdf = loadingPdfIds?.includes(visita.id);

  const fechaRango =
    visita.fecha_fin && visita.fecha_fin !== visita.fecha_inicio
      ? `${formatDate(visita.fecha_inicio)} – ${formatDate(visita.fecha_fin)}`
      : formatDate(visita.fecha_inicio);

  const showClientLogo =
    esClienteDirecto && datosCliente?.logo_path && datosCliente?.url && !logoError;

  return (
    <Box
      sx={{
        p: { xs: 2, sm: 3, md: 4 },
        maxWidth: 1280,
        width: "100%",
        mx: "auto",
      }}
    >
      {/* ===== Encabezado Ejecutivo ===== */}
      <Paper
        elevation={0}
        sx={{
          mb: 2.5,
          borderRadius: 3,
          border: `1px solid ${subtleBorder}`,
          backgroundColor: surface,
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            height: 5,
            background: `linear-gradient(90deg, ${accentPrincipal}, ${accents.general})`,
          }}
        />
        <Box sx={{ p: { xs: 2.25, sm: 3 } }}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", md: "center" }}
            spacing={2}
          >
            <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0 }}>
              <Tooltip title="Volver al listado">
                <IconButton
                  onClick={() => navigate("/Visitas")}
                  sx={{
                    border: `1px solid ${subtleBorder}`,
                    borderRadius: 2,
                    color: "text.primary",
                    flexShrink: 0,
                  }}
                >
                  <ArrowBackRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>

              {showClientLogo ? (
                <Avatar
                  src={datosCliente.url}
                  alt={nombrePrincipal}
                  variant="rounded"
                  imgProps={{ onError: () => setLogoError(true) }}
                  sx={{
                    width: 54,
                    height: 54,
                    borderRadius: 2,
                    border: `1px solid ${subtleBorder}`,
                    bgcolor: surfaceElevated,
                    flexShrink: 0,
                  }}
                />
              ) : (
                <Avatar
                  variant="rounded"
                  sx={{
                    bgcolor: `${accentPrincipal}20`,
                    color: accentPrincipal,
                    width: 52,
                    height: 52,
                    borderRadius: 2,
                    flexShrink: 0,
                  }}
                >
                  {esClienteDirecto ? <BusinessIcon /> : <StorefrontIcon />}
                </Avatar>
              )}

              <Box sx={{ minWidth: 0 }}>
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  flexWrap="wrap"
                  useFlexGap
                  sx={{ mb: 0.4 }}
                >
                  <Chip
                    size="small"
                    label={`Reporte #${visita.id}`}
                    variant="outlined"
                    sx={{ fontWeight: 700, height: 24 }}
                  />
                  <Chip
                    size="small"
                    icon={
                      esClienteDirecto ? (
                        <BusinessIcon sx={{ fontSize: 15 }} />
                      ) : (
                        <GroupsIcon sx={{ fontSize: 15 }} />
                      )
                    }
                    label={categoriaLabel}
                    sx={{
                      height: 24,
                      fontWeight: 700,
                      bgcolor: `${accentPrincipal}1F`,
                      color: accentPrincipal,
                      border: `1px solid ${accentPrincipal}40`,
                      "& .MuiChip-icon": { color: accentPrincipal },
                    }}
                  />
                  <Chip
                    size="small"
                    label={findCatalogLabel(TIPO_VISITA_CATALOG, visita.tipo_visita)}
                    sx={{
                      height: 24,
                      fontWeight: 600,
                      bgcolor: surfaceElevated,
                      border: `1px solid ${subtleBorder}`,
                    }}
                  />
                </Stack>

                <Typography
                  variant="h5"
                  fontWeight={800}
                  color="text.primary"
                  sx={{
                    letterSpacing: "-0.02em",
                    lineHeight: 1.25,
                    wordBreak: "break-word",
                  }}
                >
                  {nombrePrincipal}
                </Typography>

                {!esClienteDirecto && datosDistribuidor && (
                  <Typography variant="body2" color="text.secondary">
                    {[
                      datosDistribuidor.grupo && `Grupo ${datosDistribuidor.grupo}`,
                      datosDistribuidor.plaza && `Plaza ${datosDistribuidor.plaza}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Typography>
                )}
              </Box>
            </Stack>

            {/* Botones de acción rápida */}
            <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
              {role_id !== "4" && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<EditIcon />}
                  onClick={() => navigate(`/EditarVisita/${visita.id}`)}
                  sx={{
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 600,
                  }}
                >
                  Editar visita
                </Button>
              )}
              <Button
                variant="contained"
                color="error"
                size="small"
                disabled={descargandoPdf}
                startIcon={
                  descargandoPdf ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <PictureAsPdfIcon />
                  )
                }
                onClick={() => descargarPDF(visita.id)}
                sx={{
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 700,
                }}
              >
                {descargandoPdf ? "Generando PDF..." : "Descargar PDF"}
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Paper>

      {/* ===== Resumen Ejecutivo Rápido (KPIs de la visita) ===== */}
      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryTile
            icon={<PersonIcon fontSize="small" />}
            label="Regional responsable"
            value={visita.user?.name || "Sin información"}
            helper={visita.user?.email || "—"}
            color={accents.general}
            surface={surface}
            border={subtleBorder}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryTile
            icon={<CalendarMonthIcon fontSize="small" />}
            label="Fecha de visita"
            value={fechaRango}
            helper={`${diasEnCampo} ${diasEnCampo === 1 ? "día" : "días"} en campo`}
            color={accents.capacitacion}
            surface={surface}
            border={subtleBorder}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryTile
            icon={<GroupsIcon fontSize="small" />}
            label="Clientes visitados"
            value={clientesVisitados}
            helper={
              esClienteDirecto
                ? "Atención a cliente directo"
                : "Clientes en acompañamiento"
            }
            color={accentPrincipal}
            surface={surface}
            border={subtleBorder}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryTile
            icon={<HandshakeIcon fontSize="small" />}
            label="Segmento y acuerdos"
            value={visita.segment?.name || "Sin segmento"}
            helper={
              acuerdosList.length > 0
                ? `${acuerdosList.length} acuerdos (${acuerdosPendientes} pendientes)`
                : "Sin acuerdos registrados"
            }
            color={accents.acuerdos}
            surface={surface}
            border={subtleBorder}
          />
        </Grid>
      </Grid>

      {/* ===== Información General ===== */}
      <SectionCard
        title="Información general"
        icon={<AssignmentIcon sx={{ fontSize: 19 }} />}
        accent={accents.general}
        surface={surface}
        border={subtleBorder}
      >
        <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
          <InfoItem
            label="Tipo de visita"
            value={findCatalogLabel(TIPO_VISITA_CATALOG, visita.tipo_visita)}
          />
          <InfoItem
            label="Fecha de inicio"
            value={formatDate(visita.fecha_inicio)}
          />
          <InfoItem
            label="Fecha de término"
            value={formatDate(visita.fecha_fin || visita.fecha_inicio)}
          />
          <InfoItem label="Segmento" value={visita.segment?.name} />
        </Grid>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <InnerCard surfaceElevated={surfaceElevated} border={subtleBorder}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <FlagIcon sx={{ fontSize: 18, color: accents.general }} />
                <Typography
                  variant="caption"
                  fontWeight={700}
                  color="text.secondary"
                  sx={{ textTransform: "uppercase", letterSpacing: "0.05em" }}
                >
                  Objetivo de la visita
                </Typography>
              </Stack>
              <Typography
                variant="body2"
                color={visita.objetivo ? "text.primary" : "text.disabled"}
                sx={{ lineHeight: 1.65, whiteSpace: "pre-line" }}
              >
                {visita.objetivo || "Sin objetivo registrado"}
              </Typography>
            </InnerCard>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <InnerCard surfaceElevated={surfaceElevated} border={subtleBorder}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <EmojiEventsIcon sx={{ fontSize: 18, color: accents.acuerdos }} />
                <Typography
                  variant="caption"
                  fontWeight={700}
                  color="text.secondary"
                  sx={{ textTransform: "uppercase", letterSpacing: "0.05em" }}
                >
                  Logros / Estrategia
                </Typography>
              </Stack>
              <Typography
                variant="body2"
                color={
                  visita.logros_estrategia ? "text.primary" : "text.disabled"
                }
                sx={{ lineHeight: 1.65, whiteSpace: "pre-line" }}
              >
                {visita.logros_estrategia || "Sin logros o estrategia registrados"}
              </Typography>
            </InnerCard>
          </Grid>
        </Grid>
      </SectionCard>

      {/* ===== CLIENTE DIRECTO ===== */}
      {esClienteDirecto && datosCliente && (
        <>
          <SectionCard
            title="Información del cliente"
            icon={<BusinessIcon sx={{ fontSize: 19 }} />}
            accent={accents.clienteDirecto}
            surface={surface}
            border={subtleBorder}
          >
            <Grid container spacing={2.5}>
              <InfoItem
                label="Razón social"
                value={datosCliente.razon_social}
                md={6}
              />
              <InfoItem
                label="Tipo de cliente"
                value={
                  datosCliente.tipo_cliente
                    ? datosCliente.tipo_cliente.charAt(0).toUpperCase() +
                      datosCliente.tipo_cliente.slice(1)
                    : null
                }
                md={3}
              />
              <InfoItem label="Giro" value={datosCliente.giro} md={3} />
              <InfoItem
                label="Ubicaciones"
                value={datosCliente.ubicaciones}
                md={3}
              />
              <InfoItem
                label="Tamaño de flota"
                value={
                  datosCliente.tamanio_flota
                    ? `${datosCliente.tamanio_flota} unidades`
                    : null
                }
                md={3}
              />
              <InfoItem
                label="Edad promedio de flota"
                value={
                  datosCliente.edad_promedio_flota !== null &&
                  datosCliente.edad_promedio_flota !== undefined
                    ? `${datosCliente.edad_promedio_flota} años`
                    : null
                }
                md={3}
              />
              <InfoItem label="Cobertura" value={datosCliente.cobertura} md={3} />
              <InfoItem label="Rutas" value={datosCliente.rutas} md={12} />
            </Grid>
          </SectionCard>

          {datosCliente.contacts?.length > 0 && (
            <SectionCard
              title="Contactos del cliente"
              badge={datosCliente.contacts.length}
              icon={<PersonIcon sx={{ fontSize: 19 }} />}
              accent={accents.clienteDirecto}
              surface={surface}
              border={subtleBorder}
            >
              <Grid container spacing={2}>
                {datosCliente.contacts.map((contacto) => (
                  <Grid size={{ xs: 12, md: 6 }} key={contacto.id}>
                    <InnerCard
                      surfaceElevated={surfaceElevated}
                      border={subtleBorder}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="flex-start">
                        <Avatar
                          sx={{
                            bgcolor: `${accents.clienteDirecto}20`,
                            color: accents.clienteDirecto,
                            width: 38,
                            height: 38,
                            fontSize: 14,
                            fontWeight: 700,
                          }}
                        >
                          {getInitials(contacto.nombre)}
                        </Avatar>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography fontWeight={700} color="text.primary">
                            {contacto.nombre}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {contacto.puesto || "—"}
                          </Typography>
                          <Divider sx={{ my: 1.25, borderColor: subtleBorder }} />
                          <Stack spacing={0.5}>
                            <DataRow label="Email" value={contacto.email || "—"} />
                            <DataRow
                              label="Teléfono"
                              value={contacto.telefono || "—"}
                            />
                          </Stack>
                        </Box>
                      </Stack>
                    </InnerCard>
                  </Grid>
                ))}
              </Grid>
            </SectionCard>
          )}

          {datosCliente.fleet_info?.length > 0 && (
            <SectionCard
              title="Información de flota"
              badge={datosCliente.fleet_info.length}
              icon={<LocalShippingRoundedIcon sx={{ fontSize: 19 }} />}
              accent={accents.clienteDirecto}
              surface={surface}
              border={subtleBorder}
            >
              <Grid container spacing={2}>
                {datosCliente.fleet_info.map((flota) => {
                  const pct = Math.min(
                    Math.max(Number(flota.porcentaje_flota) || 0, 0),
                    100,
                  );
                  return (
                    <Grid size={{ xs: 12, md: 6, lg: 4 }} key={flota.id}>
                      <InnerCard
                        surfaceElevated={surfaceElevated}
                        border={subtleBorder}
                      >
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="flex-start"
                        >
                          <Box>
                            <Typography fontWeight={700} color="text.primary">
                              {flota.marca}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Modelo: {flota.modelo}
                            </Typography>
                          </Box>
                          <Chip
                            size="small"
                            label={`${flota.cantidad} uds.`}
                            sx={{
                              fontWeight: 700,
                              bgcolor: `${accents.clienteDirecto}1F`,
                              color: accents.clienteDirecto,
                            }}
                          />
                        </Stack>

                        <Divider sx={{ my: 1.25, borderColor: subtleBorder }} />

                        <Stack spacing={0.75}>
                          <DataRow
                            label="Capacidad de carga"
                            value={flota.capacidad_carga}
                          />
                          <Box>
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              sx={{ mb: 0.4 }}
                            >
                              <Typography variant="caption" color="text.secondary">
                                % de flota
                              </Typography>
                              <Typography
                                variant="caption"
                                fontWeight={700}
                                color="text.primary"
                              >
                                {pct}%
                              </Typography>
                            </Stack>
                            <Box
                              sx={{
                                height: 6,
                                borderRadius: 999,
                                bgcolor: p.action.hover,
                                overflow: "hidden",
                              }}
                            >
                              <Box
                                sx={{
                                  height: "100%",
                                  width: `${pct}%`,
                                  bgcolor: accents.clienteDirecto,
                                  borderRadius: 999,
                                }}
                              />
                            </Box>
                          </Box>
                          {flota.comentarios_aplicacion && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ pt: 0.5 }}
                            >
                              {flota.comentarios_aplicacion}
                            </Typography>
                          )}
                        </Stack>
                      </InnerCard>
                    </Grid>
                  );
                })}
              </Grid>
            </SectionCard>
          )}

          {datosCliente.sales_history?.length > 0 && (
            <SectionCard
              title="Historial de ventas"
              badge={datosCliente.sales_history.length}
              icon={<BarChartIcon sx={{ fontSize: 19 }} />}
              accent={accents.clienteDirecto}
              surface={surface}
              border={subtleBorder}
            >
              <Grid container spacing={2}>
                {datosCliente.sales_history.map((venta) => (
                  <Grid size={{ xs: 12, sm: 6, md: 4 }} key={venta.id}>
                    <InnerCard
                      surfaceElevated={surfaceElevated}
                      border={subtleBorder}
                      sx={{ textAlign: "center" }}
                    >
                      <Typography
                        variant="h4"
                        fontWeight={800}
                        sx={{ color: accents.clienteDirecto, lineHeight: 1 }}
                      >
                        {venta.anio}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mt: 0.75 }}
                      >
                        Unidades:{" "}
                        <Box component="span" fontWeight={700} color="text.primary">
                          {venta.cantidad}
                        </Box>
                      </Typography>
                    </InnerCard>
                  </Grid>
                ))}
              </Grid>
            </SectionCard>
          )}

          {datosCliente.events?.length > 0 && (
            <SectionCard
              title="Eventos"
              badge={datosCliente.events.length}
              icon={<CalendarMonthIcon sx={{ fontSize: 19 }} />}
              accent={accents.clienteDirecto}
              surface={surface}
              border={subtleBorder}
            >
              <Grid container spacing={2}>
                {datosCliente.events.map((evento) => {
                  const esAsistio = evento.tipo === "asistio";
                  const chipColor = esAsistio
                    ? accents.capacitacion
                    : accents.acuerdos;
                  return (
                    <Grid size={{ xs: 12, md: 6 }} key={evento.id}>
                      <InnerCard
                        surfaceElevated={surfaceElevated}
                        border={subtleBorder}
                      >
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                        >
                          <Typography fontWeight={700} color="text.primary">
                            {findCatalogLabel(
                              EVENTOS_CATALOG,
                              evento.nombre_evento,
                            )}
                          </Typography>
                          <Chip
                            size="small"
                            label={esAsistio ? "Asistió" : "Candidato"}
                            sx={{
                              fontWeight: 700,
                              bgcolor: `${chipColor}1F`,
                              color: chipColor,
                              border: `1px solid ${chipColor}40`,
                            }}
                          />
                        </Stack>
                        {evento.otro_evento && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 1 }}
                          >
                            <Box component="span" fontWeight={600} color="text.primary">
                              Detalle:
                            </Box>{" "}
                            {evento.otro_evento}
                          </Typography>
                        )}
                      </InnerCard>
                    </Grid>
                  );
                })}
              </Grid>
            </SectionCard>
          )}

          {datosCliente.requirements && (
            <SectionCard
              title="Requerimientos comerciales"
              icon={<AssignmentIcon sx={{ fontSize: 19 }} />}
              accent={accents.clienteDirecto}
              surface={surface}
              border={subtleBorder}
            >
              <Grid container spacing={2.5}>
                <InfoItem
                  label="Modelo de interés"
                  value={datosCliente.requirements.modelo_interes}
                />
                <InfoItem
                  label="Tipo de carrocería"
                  value={datosCliente.requirements.tipo_carroceria}
                />
                <InfoItem
                  label="Proyección de compra"
                  value={datosCliente.requirements.proyeccion_compra}
                />
                <InfoItem
                  label="Financiamiento"
                  value={findCatalogLabel(
                    FINANCIAMIENTOS_CATALOG,
                    datosCliente.requirements.financiamiento,
                  )}
                />
                <InfoItem
                  label="Tiempo de entrega"
                  value={datosCliente.requirements.tiempo_entrega}
                />
                <InfoItem
                  label="Lugar de entrega"
                  value={datosCliente.requirements.lugar_entrega}
                />
                <InfoItem
                  label="Distribuidor asignado"
                  value={datosCliente.requirements.distribuidor}
                />
                <InfoItem
                  label="Requiere Demo"
                  value={datosCliente.requirements.demo ? "Sí" : "No"}
                />
                {datosCliente.requirements.otro && (
                  <InfoItem
                    label="Comentarios / Otro"
                    value={datosCliente.requirements.otro}
                    md={12}
                  />
                )}
              </Grid>
            </SectionCard>
          )}
        </>
      )}

      {/* ===== DISTRIBUIDOR ===== */}
      {!esClienteDirecto && datosDistribuidor && (
        <>
          <SectionCard
            title="Información del distribuidor"
            icon={<StorefrontIcon sx={{ fontSize: 19 }} />}
            accent={accents.distribuidor}
            surface={surface}
            border={subtleBorder}
          >
            <Grid container spacing={2.5}>
              <InfoItem
                label="Distribuidor"
                value={datosDistribuidor.distribuidor}
                md={4}
              />
              <InfoItem label="Plaza" value={datosDistribuidor.plaza} md={4} />
              <InfoItem label="Grupo" value={datosDistribuidor.grupo} md={4} />
            </Grid>
          </SectionCard>

          {datosDistribuidor.temas_revisados?.length > 0 && (
            <SectionCard
              title="Temas revisados"
              badge={datosDistribuidor.temas_revisados.length}
              icon={<AssignmentIcon sx={{ fontSize: 19 }} />}
              accent={accents.distribuidor}
              surface={surface}
              border={subtleBorder}
            >
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {datosDistribuidor.temas_revisados.map((tema, index) => (
                  <Chip
                    key={index}
                    label={findCatalogLabel(TEMAS_CATALOG, tema)}
                    sx={{
                      bgcolor: `${accents.distribuidor}1C`,
                      color: accents.distribuidor,
                      border: `1px solid ${accents.distribuidor}40`,
                      fontWeight: 600,
                    }}
                  />
                ))}
              </Stack>
            </SectionCard>
          )}

          {datosDistribuidor.participantes?.length > 0 && (
            <SectionCard
              title="Participantes"
              badge={datosDistribuidor.participantes.length}
              icon={<GroupsIcon sx={{ fontSize: 19 }} />}
              accent={accents.distribuidor}
              surface={surface}
              border={subtleBorder}
            >
              <Grid container spacing={2}>
                {datosDistribuidor.participantes.map((participante, index) => {
                  const nombre =
                    typeof participante === "object"
                      ? participante?.nombre
                      : String(participante ?? "");
                  return (
                    <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                      <InnerCard
                        surfaceElevated={surfaceElevated}
                        border={subtleBorder}
                      >
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Avatar
                            sx={{
                              bgcolor: `${accents.distribuidor}20`,
                              color: accents.distribuidor,
                              width: 34,
                              height: 34,
                              fontSize: 13,
                              fontWeight: 700,
                            }}
                          >
                            {getInitials(nombre)}
                          </Avatar>
                          <Typography fontWeight={600} color="text.primary">
                            {nombre || "—"}
                          </Typography>
                        </Stack>
                      </InnerCard>
                    </Grid>
                  );
                })}
              </Grid>
            </SectionCard>
          )}

          {datosDistribuidor.leads?.length > 0 && (
            <SectionCard
              title="Datos de acompañamiento (clientes visitados)"
              badge={`${datosDistribuidor.leads.length} ${datosDistribuidor.leads.length === 1 ? "cliente" : "clientes"}`}
              icon={<PersonIcon sx={{ fontSize: 19 }} />}
              accent={accents.distribuidor}
              surface={surface}
              border={subtleBorder}
            >
              <Grid container spacing={2}>
                {datosDistribuidor.leads.map((lead) => {
                  const avance = Math.min(
                    Math.max(Number(lead.porcentaje_avance) || 0, 0),
                    100,
                  );
                  return (
                    <Grid size={{ xs: 12, md: 6 }} key={lead.id}>
                      <InnerCard
                        surfaceElevated={surfaceElevated}
                        border={subtleBorder}
                      >
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="flex-start"
                          spacing={1.5}
                        >
                          <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="center"
                            sx={{ minWidth: 0 }}
                          >
                            <Avatar
                              sx={{
                                width: 34,
                                height: 34,
                                fontSize: 13,
                                fontWeight: 700,
                                bgcolor: `${accents.distribuidor}20`,
                                color: accents.distribuidor,
                              }}
                            >
                              {getInitials(lead.cliente)}
                            </Avatar>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography
                                fontWeight={700}
                                color="text.primary"
                                noWrap
                              >
                                {lead.cliente}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                display="block"
                              >
                                Modelo de interés:{" "}
                                <strong>{lead.modelo_interes || "—"}</strong>
                              </Typography>
                            </Box>
                          </Stack>
                          <Chip
                            size="small"
                            label={`${avance}%`}
                            sx={{
                              fontWeight: 700,
                              bgcolor: `${accents.distribuidor}1F`,
                              color: accents.distribuidor,
                            }}
                          />
                        </Stack>

                        <Box sx={{ mt: 1.5 }}>
                          <Box
                            sx={{
                              height: 7,
                              borderRadius: 999,
                              bgcolor: p.action.hover,
                              overflow: "hidden",
                            }}
                          >
                            <Box
                              sx={{
                                height: "100%",
                                width: `${avance}%`,
                                bgcolor: accents.distribuidor,
                                borderRadius: 999,
                              }}
                            />
                          </Box>
                        </Box>

                        {lead.comentarios && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 1.25, whiteSpace: "pre-line" }}
                          >
                            {lead.comentarios}
                          </Typography>
                        )}
                      </InnerCard>
                    </Grid>
                  );
                })}
              </Grid>
            </SectionCard>
          )}

          {datosDistribuidor.comentarios_adicionales && (
            <SectionCard
              title="Comentarios adicionales"
              icon={<AssignmentIcon sx={{ fontSize: 19 }} />}
              accent={accents.distribuidor}
              surface={surface}
              border={subtleBorder}
            >
              <Typography
                variant="body2"
                color="text.primary"
                sx={{ lineHeight: 1.7, whiteSpace: "pre-line" }}
              >
                {datosDistribuidor.comentarios_adicionales}
              </Typography>
            </SectionCard>
          )}

          {datosDistribuidor.commercial_indicators?.length > 0 && (
            <SectionCard
              title="Indicadores comerciales"
              badge={datosDistribuidor.commercial_indicators.length}
              icon={<BarChartIcon sx={{ fontSize: 19 }} />}
              accent={accents.distribuidor}
              surface={surface}
              border={subtleBorder}
            >
              <TableContainer
                sx={{
                  borderRadius: 2,
                  border: `1px solid ${subtleBorder}`,
                }}
              >
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: surfaceElevated }}>
                      <TableCell sx={{ fontWeight: 700, py: 1.25 }}>
                        MODELO
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        BP 2025
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        WHOLE YTD
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, minWidth: 150 }} align="center">
                        % AVANCE
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        RETAIL YTD
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        INVENTARIO
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">
                        BACK ORDER
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {datosDistribuidor.commercial_indicators.map((ind) => {
                      const pct = Math.min(
                        Math.max(Number(ind.porcentaje_avance) || 0, 0),
                        100,
                      );
                      return (
                        <TableRow
                          key={ind.id}
                          hover
                          sx={{
                            "& td": { borderBottom: `1px solid ${subtleBorder}` },
                          }}
                        >
                          <TableCell sx={{ fontWeight: 700 }}>
                            {ind.modelo}
                          </TableCell>
                          <TableCell align="right">
                            {ind.bp_2025 ?? "—"}
                          </TableCell>
                          <TableCell align="right">
                            {ind.whole_ytd ?? "—"}
                          </TableCell>
                          <TableCell align="center">
                            <Stack
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              justifyContent="center"
                            >
                              <Box
                                sx={{
                                  flex: 1,
                                  maxWidth: 90,
                                  height: 6,
                                  borderRadius: 999,
                                  bgcolor: p.action.hover,
                                  overflow: "hidden",
                                }}
                              >
                                <Box
                                  sx={{
                                    height: "100%",
                                    width: `${pct}%`,
                                    bgcolor: accents.distribuidor,
                                  }}
                                />
                              </Box>
                              <Typography
                                variant="caption"
                                fontWeight={700}
                                color="text.primary"
                              >
                                {ind.porcentaje_avance ?? 0}%
                              </Typography>
                            </Stack>
                          </TableCell>
                          <TableCell align="right">
                            {ind.retail_ytd ?? "—"}
                          </TableCell>
                          <TableCell align="right">
                            {ind.inventario ?? "—"}
                          </TableCell>
                          <TableCell align="right">
                            {ind.back_order ?? "—"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </SectionCard>
          )}
        </>
      )}

      {/* ===== DATOS DE CAPACITACIÓN ===== */}
      {visita.training_data &&
        (visita.training_data.tipo ||
          visita.training_data.tema_principal ||
          visita.training_data.num_personas ||
          visita.training_data.comentarios) && (
          <SectionCard
            title="Datos de capacitación"
            icon={<SchoolIcon sx={{ fontSize: 19 }} />}
            accent={accents.capacitacion}
            surface={surface}
            border={subtleBorder}
          >
            <Grid container spacing={2.5}>
              <InfoItem
                label="Tipo"
                value={findCatalogLabel(
                  TIPOS_CAPACITACION_CATALOG,
                  visita.training_data.tipo,
                )}
                md={4}
              />
              <InfoItem
                label="Tema principal"
                value={visita.training_data.tema_principal}
                md={4}
              />
              <InfoItem
                label="Número de personas"
                value={visita.training_data.num_personas}
                md={4}
              />
              {visita.training_data.comentarios && (
                <InfoItem
                  label="Comentarios"
                  value={visita.training_data.comentarios}
                  md={12}
                />
              )}
            </Grid>
          </SectionCard>
        )}

      {/* ===== ACUERDOS / ACTIVIDADES ===== */}
      {acuerdosList.length > 0 && (
        <SectionCard
          title="Acuerdos y actividades"
          badge={acuerdosList.length}
          icon={<HandshakeIcon sx={{ fontSize: 19 }} />}
          accent={accents.acuerdos}
          surface={surface}
          border={subtleBorder}
        >
          <Grid container spacing={2}>
            {acuerdosList.map((acuerdo) => {
              const dates = acuerdo.dates ?? [];
              const original =
                dates.find((d) => d.numero_reprogramacion === 0)
                  ?.fecha_compromiso ?? acuerdo.fecha_compromiso;
              const vigente =
                dates.find((d) => d.estado === 2) ?? dates[dates.length - 1];
              const fechaVigente =
                vigente?.fecha_compromiso ?? acuerdo.fecha_compromiso;
              const estadoInfo = getEstadoChipInfo(acuerdo);
              const reprogramaciones = dates.length > 1 ? dates.length - 1 : 0;

              return (
                <Grid size={12} key={acuerdo.id}>
                  <InnerCard
                    surfaceElevated={surfaceElevated}
                    border={subtleBorder}
                    sx={{ borderLeft: `4px solid ${accents.acuerdos}` }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      alignItems={{ xs: "flex-start", sm: "center" }}
                      spacing={1}
                    >
                      <Typography fontWeight={700} color="text.primary">
                        {acuerdo.acuerdo}
                      </Typography>
                      <Chip
                        size="small"
                        label={estadoInfo.label}
                        color={estadoInfo.color}
                        icon={estadoInfo.icon}
                        sx={{ fontWeight: 600 }}
                      />
                    </Stack>

                    <Divider sx={{ my: 1.5, borderColor: subtleBorder }} />

                    <Grid container spacing={2}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <DataRow
                          label="Responsable"
                          value={acuerdo.responsable}
                        />
                        <DataRow
                          label="Seguimiento"
                          value={acuerdo.seguimiento}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <DataRow
                          label="Fecha compromiso original"
                          value={formatDate(original)}
                        />
                        <DataRow
                          label="Fecha vigente"
                          value={formatDate(fechaVigente)}
                        />
                        {acuerdo.status === 2 && acuerdo.completado_at && (
                          <DataRow
                            label="Completado el"
                            value={formatDate(acuerdo.completado_at)}
                          />
                        )}
                      </Grid>
                    </Grid>

                    {acuerdo.status === 3 && acuerdo.motivo_cancelacion && (
                      <Box
                        sx={{
                          mt: 1.5,
                          p: 1.5,
                          borderRadius: 1.5,
                          bgcolor: p.action.hover,
                          border: `1px solid ${subtleBorder}`,
                        }}
                      >
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          fontWeight={700}
                        >
                          Motivo de cancelación
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.primary"
                          sx={{ mt: 0.25 }}
                        >
                          {acuerdo.motivo_cancelacion}
                        </Typography>
                      </Box>
                    )}

                    {reprogramaciones > 0 && (
                      <Box sx={{ mt: 1.75 }}>
                        <Stack
                          direction="row"
                          spacing={0.75}
                          alignItems="center"
                          sx={{ mb: 1 }}
                        >
                          <EventRepeatIcon
                            sx={{ fontSize: 16, color: "text.secondary" }}
                          />
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            fontWeight={700}
                          >
                            Historial de reprogramaciones ({reprogramaciones})
                          </Typography>
                        </Stack>

                        <Stack spacing={1}>
                          {dates
                            .slice()
                            .sort(
                              (a, b) =>
                                a.numero_reprogramacion -
                                b.numero_reprogramacion,
                            )
                            .map((d) => (
                              <Box
                                key={d.id}
                                sx={{
                                  pl: 1.5,
                                  borderLeft: `2px solid ${accents.acuerdos}`,
                                }}
                              >
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  alignItems="center"
                                  flexWrap="wrap"
                                >
                                  <Typography
                                    variant="body2"
                                    fontWeight={600}
                                    color="text.primary"
                                  >
                                    {d.numero_reprogramacion === 0
                                      ? "Fecha original"
                                      : `Reprogramación ${d.numero_reprogramacion}`}
                                    : {formatDate(d.fecha_compromiso)}
                                  </Typography>
                                  {d.estado === 2 && (
                                    <Chip
                                      label="Vigente"
                                      size="small"
                                      color="success"
                                      sx={{ height: 18, fontSize: 10 }}
                                    />
                                  )}
                                </Stack>
                                {d.motivo_reprogramacion && (
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    display="block"
                                  >
                                    Motivo: {d.motivo_reprogramacion}
                                  </Typography>
                                )}
                                {d.user?.name && (
                                  <Typography
                                    variant="caption"
                                    color="text.disabled"
                                    display="block"
                                  >
                                    {d.user.name} · {formatDate(d.created_at)}
                                  </Typography>
                                )}
                              </Box>
                            ))}
                        </Stack>
                      </Box>
                    )}
                  </InnerCard>
                </Grid>
              );
            })}
          </Grid>
        </SectionCard>
      )}

      {/* ===== EVIDENCIAS ===== */}
      {visita.attachments?.length > 0 && (
        <SectionCard
          title="Evidencias fotográficas y anexos"
          badge={visita.attachments.length}
          icon={<PhotoLibraryIcon sx={{ fontSize: 19 }} />}
          accent={accents.evidencias}
          surface={surface}
          border={subtleBorder}
        >
          <Grid container spacing={2}>
            {visita.attachments.map((archivo) => {
              const esImagen = isImageFile(
                archivo.filename,
                archivo.mime_type,
              );
              const {
                icon: FileIcon,
                color,
                label,
              } = getFileTypeInfo(archivo.filename);

              return (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={archivo.id}>
                  <Paper
                    elevation={0}
                    onClick={() =>
                      esImagen
                        ? setLightbox(archivo)
                        : window.open(archivo.url, "_blank", "noreferrer")
                    }
                    sx={{
                      cursor: esImagen ? "zoom-in" : "pointer",
                      borderRadius: 2.25,
                      overflow: "hidden",
                      border: `1px solid ${subtleBorder}`,
                      backgroundColor: surfaceElevated,
                      transition: "transform 180ms ease, border-color 180ms ease",
                      "&:hover": {
                        transform: "translateY(-2px)",
                      },
                      "&:hover img": {
                        transform: "scale(1.04)",
                      },
                    }}
                  >
                    {esImagen ? (
                      <Box sx={{ height: 210, overflow: "hidden" }}>
                        <Box
                          component="img"
                          src={archivo.url}
                          alt={archivo.filename}
                          loading="lazy"
                          sx={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: "block",
                            transition: "transform 220ms ease",
                          }}
                        />
                      </Box>
                    ) : (
                      <Box
                        sx={{
                          height: 210,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 1,
                          p: 2,
                        }}
                      >
                        <FileIcon sx={{ fontSize: 52, color }} />
                        <Chip size="small" label={label} variant="outlined" />
                        <Stack
                          direction="row"
                          spacing={0.5}
                          alignItems="center"
                          sx={{ color: "text.secondary", mt: 0.5 }}
                        >
                          <OpenInNewIcon sx={{ fontSize: 14 }} />
                          <Typography variant="caption">
                            Abrir documento
                          </Typography>
                        </Stack>
                      </Box>
                    )}
                    <Box
                      sx={{
                        px: 1.5,
                        py: 1,
                        borderTop: `1px solid ${subtleBorder}`,
                      }}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        noWrap
                        display="block"
                        title={archivo.filename}
                      >
                        {archivo.filename}
                      </Typography>
                    </Box>
                  </Paper>
                </Grid>
              );
            })}
          </Grid>
        </SectionCard>
      )}

      {/* ===== Lightbox ===== */}
      <Dialog
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        maxWidth="lg"
        TransitionComponent={Fade}
        slotProps={{
          paper: { sx: { bgcolor: "transparent", boxShadow: "none" } },
        }}
      >
        <Box sx={{ position: "relative" }}>
          <IconButton
            onClick={() => setLightbox(null)}
            sx={{
              position: "absolute",
              top: 10,
              right: 10,
              bgcolor: "rgba(0,0,0,0.65)",
              color: "#fff",
              "&:hover": { bgcolor: "rgba(0,0,0,0.85)" },
            }}
          >
            <CloseRoundedIcon />
          </IconButton>
          {lightbox && (
            <Box
              component="img"
              src={lightbox.url}
              alt={lightbox.filename}
              sx={{
                maxWidth: "90vw",
                maxHeight: "85vh",
                display: "block",
                borderRadius: 2,
              }}
            />
          )}
        </Box>
      </Dialog>
    </Box>
  );
}

export default function DetalleVisitas() {
  return (
    <Layout>
      <DetalleVisitasContent />
    </Layout>
  );
}
