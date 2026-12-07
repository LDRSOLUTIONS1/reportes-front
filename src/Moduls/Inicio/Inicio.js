import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Chip,
  Collapse,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
} from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import * as XLSX from "xlsx";

import PersonIcon from "@mui/icons-material/Person";
import EmailIcon from "@mui/icons-material/Email";
import BadgeIcon from "@mui/icons-material/Badge";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import BusinessIcon from "@mui/icons-material/Business";
import TourIcon from "@mui/icons-material/Tour";
import GroupsIcon from "@mui/icons-material/Groups";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import AddIcon from "@mui/icons-material/Add";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import BarChartIcon from "@mui/icons-material/BarChart";
import SupervisorAccountIcon from "@mui/icons-material/SupervisorAccount";

import Layout from "../../Components/Layout/Layout";
import AuthContext from "../../Context/Auth/AuthContext";
import VisitasContext from "../../Context/Visitas/VisitasContext";
import { dateFormatter } from "../../Utils/dateFormatter";
import useThemeTokens from "../../Utils/useThemeTokens";
import {
  TIPO_VISITA_MAP,
  VISIT_TYPE_MAP,
  aggregateVisitasByRegional,
  filterVisitasByMonth,
  formatMonthLabel,
  getAvailableMonths,
  getClientesVisitados,
  getDestinatarioVisita,
  getDiasVisita,
  getFechaVisitaTexto,
} from "../../Utils/visitasMetrics";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  ChartTooltip,
  Legend,
);

const getSaludo = () => {
  const hora = new Date().getHours();
  if (hora >= 5 && hora < 12) return "Buenos días";
  if (hora >= 12 && hora < 19) return "Buenas tardes";
  return "Buenas noches";
};

const getNombreRol = (roleId) => {
  const roles = {
    1: "Super Administrador",
    2: "Administrador",
    3: "Manager",
    4: "Consultor",
  };
  return roles[Number(roleId)] || "Usuario";
};

const getEstado = (estado) => {
  const estados = {
    1: "Inactivo",
    2: "Activo",
  };
  return estados[Number(estado)] || "Sin definir";
};

const METRIC_CONFIG = {
  totalVisitas: {
    label: "Visitas registradas",
    shortLabel: "Visitas",
    axisTitle: "Visitas registradas",
  },
  clientesVisitados: {
    label: "Clientes visitados",
    shortLabel: "Clientes",
    axisTitle: "Total de clientes visitados",
  },
  diasEnCampo: {
    label: "Días en campo",
    shortLabel: "Días campo",
    axisTitle: "Días calendario únicos en campo",
  },
};

function DashboardKpi({ label, value, helper, icon, color, surface, border }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.25,
        height: "100%",
        borderRadius: 2.5,
        backgroundColor: surface,
        border: `1px solid ${border}`,
        borderLeft: `4px solid ${color}`,
        display: "flex",
        alignItems: "center",
        gap: 2,
        transition: "transform 0.18s ease, box-shadow 0.18s ease",
        "&:hover": {
          transform: "translateY(-2px)",
        },
      }}
    >
      <Box
        sx={{
          width: 46,
          height: 46,
          borderRadius: 2,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color,
          backgroundColor: `${color}20`,
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" fontWeight={600}>
          {label}
        </Typography>
        <Typography
          variant="h4"
          fontWeight={800}
          color="text.primary"
          sx={{ lineHeight: 1.15, my: 0.25 }}
        >
          {value}
        </Typography>
        {helper && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block" }}
          >
            {helper}
          </Typography>
        )}
      </Box>
    </Paper>
  );
}

/**
 * Contenido interno montado DENTRO de <Layout> (<AppProvider>) para recibir
 * el contexto reactivo real de modo oscuro / claro y variables CSS.
 */
function InicioDashboardContent() {
  const {
    p,
    isDark,
    tint,
    surface,
    surfaceElevated,
    surfaceChart,
    subtleBorder,
  } = useThemeTokens();

  const navigate = useNavigate();
  const { usuario, loading } = useContext(AuthContext);
  const { visitas, GetVisitas } = useContext(VisitasContext);

  const [saludo, setSaludo] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [chartMetric, setChartMetric] = useState("totalVisitas");
  const [showAccount, setShowAccount] = useState(false);

  useEffect(() => {
    setSaludo(getSaludo());
    GetVisitas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const user = usuario?.user;
  const nombreUsuario = user?.name || "Usuario";
  const roleId = user?.role_id ?? localStorage.getItem("role_id");

  const availableMonths = useMemo(() => {
    const months = getAvailableMonths(visitas);
    const now = new Date();
    const nowKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    if (!months.some((m) => m.value === nowKey)) {
      return [
        { value: nowKey, label: formatMonthLabel(nowKey) },
        ...months,
      ].sort((a, b) => b.value.localeCompare(a.value));
    }
    return months;
  }, [visitas]);

  const filteredVisitas = useMemo(
    () => filterVisitasByMonth(visitas, selectedMonth),
    [visitas, selectedMonth],
  );

  const regionalStats = useMemo(
    () => aggregateVisitasByRegional(filteredVisitas),
    [filteredVisitas],
  );

  const totals = useMemo(() => {
    const totalVisitas = filteredVisitas.length;
    const totalDirecto = filteredVisitas.filter(
      (v) => v.visit_type === "cliente_directo",
    ).length;
    const totalDistribuidor = filteredVisitas.filter(
      (v) => v.visit_type === "distribuidor",
    ).length;
    const totalClientesVisitados = regionalStats.reduce(
      (acc, r) => acc + r.clientesVisitados,
      0,
    );
    const totalDiasEnCampo = regionalStats.reduce(
      (acc, r) => acc + r.diasEnCampo,
      0,
    );

    return {
      totalVisitas,
      totalDirecto,
      totalDistribuidor,
      totalClientesVisitados,
      totalDiasEnCampo,
      totalRegionales: regionalStats.length,
    };
  }, [filteredVisitas, regionalStats]);

  const exportDashboardExcel = (monthToExport = selectedMonth) => {
    const sourceVisitas = filterVisitasByMonth(visitas, monthToExport);
    const sourceRegional = aggregateVisitasByRegional(sourceVisitas);
    const periodLabel = formatMonthLabel(monthToExport);

    const summaryHeaders = [
      "Gerente Regional",
      "Correo Electrónico",
      "Segmento",
      "Periodo",
      "Visitas Registradas",
      "Visitas Cliente Directo",
      "Visitas Distribuidor",
      "Días en Campo",
      "Total de Clientes Visitados",
    ];

    const summaryRows = sourceRegional.map((r) => ({
      "Gerente Regional": r.nombre,
      "Correo Electrónico": r.email || "Sin correo",
      Segmento: r.segmentos,
      Periodo: periodLabel,
      "Visitas Registradas": r.totalVisitas,
      "Visitas Cliente Directo": r.visitasDirecto,
      "Visitas Distribuidor": r.visitasDistribuidor,
      "Días en Campo": r.diasEnCampo,
      "Total de Clientes Visitados": r.clientesVisitados,
    }));

    if (sourceRegional.length > 0) {
      summaryRows.push({
        "Gerente Regional": "TOTAL GENERAL",
        "Correo Electrónico": "",
        Segmento: "",
        Periodo: periodLabel,
        "Visitas Registradas": sourceRegional.reduce(
          (a, r) => a + r.totalVisitas,
          0,
        ),
        "Visitas Cliente Directo": sourceRegional.reduce(
          (a, r) => a + r.visitasDirecto,
          0,
        ),
        "Visitas Distribuidor": sourceRegional.reduce(
          (a, r) => a + r.visitasDistribuidor,
          0,
        ),
        "Días en Campo": sourceRegional.reduce((a, r) => a + r.diasEnCampo, 0),
        "Total de Clientes Visitados": sourceRegional.reduce(
          (a, r) => a + r.clientesVisitados,
          0,
        ),
      });
    }

    const detailHeaders = [
      "Id",
      "Cliente / Distribuidor",
      "Total de clientes visitados",
      "Días en campo (visita)",
      "Gerente Regional",
      "Correo Regional",
      "Categoría",
      "Tipo de visita",
      "Objetivo de la visita",
      "Logros / Estrategia",
      "Segmento",
      "Fecha inicio",
      "Fecha fin",
      "Fecha de la visita",
      "Creado en",
    ];

    const detailRows = sourceVisitas.map((v) => ({
      Id: v.id,
      "Cliente / Distribuidor": getDestinatarioVisita(v),
      "Total de clientes visitados": getClientesVisitados(v),
      "Días en campo (visita)": getDiasVisita(v),
      "Gerente Regional": v.user?.name ?? "Sin nombre",
      "Correo Regional": v.user?.email ?? "Sin correo",
      Categoría: VISIT_TYPE_MAP[v.visit_type] ?? v.visit_type ?? "",
      "Tipo de visita": TIPO_VISITA_MAP[v.tipo_visita] ?? v.tipo_visita ?? "",
      "Objetivo de la visita": v.objetivo ?? "",
      "Logros / Estrategia": v.logros_estrategia ?? "",
      Segmento: v.segment?.name ?? "Sin segmento",
      "Fecha inicio": dateFormatter(v.fecha_inicio) || v.fecha_inicio || "",
      "Fecha fin":
        dateFormatter(v.fecha_fin || v.fecha_inicio) ||
        v.fecha_fin ||
        v.fecha_inicio ||
        "",
      "Fecha de la visita": getFechaVisitaTexto(v),
      "Creado en": dateFormatter(v.created_at) || "",
    }));

    const fitColumns = (headers, dataRows) =>
      headers.map((h) => {
        const maxLen = dataRows.reduce(
          (acc, row) => Math.max(acc, String(row[h] ?? "").length),
          h.length,
        );
        return { wch: Math.min(Math.max(maxLen + 3, 12), 52) };
      });

    const wb = XLSX.utils.book_new();

    const wsSummary = XLSX.utils.json_to_sheet(summaryRows, {
      header: summaryHeaders,
    });
    wsSummary["!cols"] = fitColumns(summaryHeaders, summaryRows);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Resumen por Regional");

    const wsDetail = XLSX.utils.json_to_sheet(detailRows, {
      header: detailHeaders,
    });
    wsDetail["!cols"] = fitColumns(detailHeaders, detailRows);
    XLSX.utils.book_append_sheet(wb, wsDetail, "Historial de Visitas");

    const safePeriod =
      monthToExport === "all" ? "Historial_Completo" : monthToExport;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    XLSX.writeFile(
      wb,
      `Reporte_Visitas_Comerciales_${safePeriod}_${today}.xlsx`,
    );
  };

  // Colores para Chart.js Canvas (reactivos a modo claro / oscuro)
  const canvasText = isDark ? "#F1F5F9" : "#0F172A";
  const canvasMuted = isDark ? "#94A3B8" : "#64748B";
  const canvasGrid = isDark
    ? "rgba(148, 163, 184, 0.14)"
    : "rgba(15, 23, 42, 0.08)";
  const barPrimary = isDark ? "#6EC6FF" : "#0284C7";
  const barSecondary = isDark ? "#38BDF8" : "#29B6F6";

  const kpiColors = {
    visitas: isDark ? "#38BDF8" : "#0288D1",
    clientes: isDark ? "#A78BFA" : "#7A5CDB",
    dias: isDark ? "#4ADE80" : "#2E7D32",
    regionales: isDark ? "#FB923C" : "#ED6C02",
  };

  const metricInfo = METRIC_CONFIG[chartMetric] || METRIC_CONFIG.totalVisitas;

  const chartData = useMemo(
    () => ({
      labels: regionalStats.map((r) => r.nombre),
      datasets: [
        {
          label: metricInfo.label,
          data: regionalStats.map((r) => r[chartMetric]),
          backgroundColor: (ctx) => {
            const { chart } = ctx;
            const { ctx: c, chartArea } = chart;
            if (!chartArea) return barPrimary;
            const grad = c.createLinearGradient(
              chartArea.left,
              0,
              chartArea.right,
              0,
            );
            grad.addColorStop(0, barSecondary);
            grad.addColorStop(1, barPrimary);
            return grad;
          },
          hoverBackgroundColor: barPrimary,
          borderRadius: 6,
          barThickness: regionalStats.length <= 5 ? 30 : 22,
          maxBarThickness: 34,
        },
      ],
    }),
    [
      regionalStats,
      chartMetric,
      metricInfo.label,
      barPrimary,
      barSecondary,
    ],
  );

  const chartOptions = useMemo(
    () => ({
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: {
          right: 48,
          left: 4,
          top: 6,
          bottom: 4,
        },
      },
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: isDark ? "#1E293B" : "#FFFFFF",
          titleColor: canvasText,
          bodyColor: canvasText,
          borderColor: isDark
            ? "rgba(148, 163, 184, 0.28)"
            : "rgba(15, 23, 42, 0.14)",
          borderWidth: 1,
          padding: 12,
          callbacks: {
            label: (ctx) => ` ${metricInfo.label}: ${ctx.parsed.x}`,
            afterBody: (items) => {
              const idx = items?.[0]?.dataIndex;
              const reg = regionalStats[idx];
              if (!reg) return [];
              return [
                `Desglose: ${reg.visitasDirecto} directo · ${reg.visitasDistribuidor} distribuidor`,
                `Días únicos en campo: ${reg.diasEnCampo}`,
                `Clientes visitados: ${reg.clientesVisitados}`,
              ];
            },
          },
        },
        datalabels: {
          color: canvasText,
          anchor: "end",
          align: "end",
          offset: 6,
          clip: false,
          font: {
            weight: "bold",
            size: 13,
          },
          formatter: (val) => val,
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          grace: "12%",
          ticks: {
            color: canvasMuted,
            precision: 0,
            font: { size: 12 },
          },
          grid: {
            color: canvasGrid,
          },
          border: {
            display: false,
          },
          title: {
            display: true,
            text: metricInfo.axisTitle,
            color: canvasMuted,
            font: {
              size: 12,
              weight: "600",
            },
            padding: { top: 8 },
          },
        },
        y: {
          ticks: {
            color: canvasText,
            font: {
              size: 12.5,
              weight: "600",
            },
          },
          grid: {
            display: false,
          },
          border: {
            color: canvasGrid,
          },
        },
      },
    }),
    [
      isDark,
      canvasText,
      canvasMuted,
      canvasGrid,
      metricInfo.label,
      metricInfo.axisTitle,
      regionalStats,
    ],
  );

  const chartHeight = Math.max(260, regionalStats.length * 50 + 84);

  return (
    <Box
      sx={{
        px: { xs: 2, sm: 3, md: 4 },
        py: { xs: 2.5, md: 3.5 },
        maxWidth: 1440,
        width: "100%",
        mx: "auto",
      }}
    >
      {loading ? (
        <Box
          sx={{
            minHeight: "70vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Typography color="text.secondary">
            Cargando información del dashboard...
          </Typography>
        </Box>
      ) : (
        <Stack spacing={3}>
          {/* ===== Saludo compacto ===== */}
          <Paper
            elevation={0}
            sx={{
              px: { xs: 2.5, md: 3.5 },
              py: { xs: 2, md: 2.5 },
              borderRadius: 3,
              border: `1px solid ${subtleBorder}`,
              background: isDark
                ? "linear-gradient(135deg, rgba(56, 189, 248, 0.14), rgba(24, 28, 36, 0.96))"
                : "linear-gradient(135deg, rgba(2, 132, 199, 0.09), rgba(255, 255, 255, 1))",
            }}
          >
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              alignItems={{ xs: "flex-start", md: "center" }}
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={2} alignItems="center">
                <Avatar
                  sx={{
                    width: 54,
                    height: 54,
                    fontSize: 22,
                    fontWeight: 700,
                    bgcolor: "primary.main",
                  }}
                >
                  {nombreUsuario.charAt(0).toUpperCase()}
                </Avatar>
                <Box>
                  <Stack
                    direction="row"
                    spacing={1.25}
                    alignItems="center"
                    flexWrap="wrap"
                    useFlexGap
                  >
                    <Typography
                      variant="h5"
                      fontWeight={800}
                      color="text.primary"
                      sx={{ fontSize: { xs: "1.25rem", md: "1.5rem" } }}
                    >
                      {saludo}, {nombreUsuario}
                    </Typography>
                    <Chip
                      label={getNombreRol(roleId)}
                      size="small"
                      color="primary"
                      sx={{ fontWeight: 600 }}
                    />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    Sistema de Informes de Visitas Comerciales · Panel ejecutivo
                    y descargas
                  </Typography>
                </Box>
              </Stack>

              <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<TourIcon />}
                  onClick={() => navigate("/Visitas")}
                  sx={{
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 600,
                  }}
                >
                  Ver visitas
                </Button>
                {String(roleId) !== "4" && (
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => navigate("/NuevaVisita")}
                    sx={{
                      borderRadius: 2,
                      textTransform: "none",
                      fontWeight: 600,
                    }}
                  >
                    Nueva visita
                  </Button>
                )}
              </Stack>
            </Stack>
          </Paper>

          {/* ===== Barra de control y descarga de historial ===== */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 2.5 },
              borderRadius: 3,
              backgroundColor: surface,
              border: `1px solid ${subtleBorder}`,
            }}
          >
            <Stack
              direction={{ xs: "column", lg: "row" }}
              spacing={2}
              alignItems={{ xs: "stretch", lg: "center" }}
              justifyContent="space-between"
            >
              <Box>
                <Typography variant="h6" fontWeight={700} color="text.primary">
                  Visualización y reporte de visitas comerciales
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Filtra por mes o consulta el historial completo con días en
                  campo y total de clientes visitados por gerente regional.
                </Typography>
              </Box>

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                alignItems={{ xs: "stretch", sm: "center" }}
                flexWrap="wrap"
                useFlexGap
              >
                <TextField
                  select
                  size="small"
                  label="Periodo"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  sx={{ minWidth: 210 }}
                >
                  <MenuItem value="all">Todo el historial</MenuItem>
                  {availableMonths.map((m) => (
                    <MenuItem key={m.value} value={m.value}>
                      {m.label}
                    </MenuItem>
                  ))}
                </TextField>

                <Button
                  variant="contained"
                  color="success"
                  startIcon={<FileDownloadIcon />}
                  onClick={() => exportDashboardExcel(selectedMonth)}
                  disabled={filteredVisitas.length === 0}
                  sx={{
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 700,
                  }}
                >
                  {selectedMonth === "all"
                    ? "Descargar historial Excel (.xlsx)"
                    : `Descargar ${formatMonthLabel(selectedMonth)} (.xlsx)`}
                </Button>

                {selectedMonth !== "all" && (
                  <Button
                    variant="outlined"
                    startIcon={<FileDownloadIcon />}
                    onClick={() => exportDashboardExcel("all")}
                    disabled={!visitas?.length}
                    sx={{
                      borderRadius: 2,
                      textTransform: "none",
                      fontWeight: 600,
                    }}
                  >
                    Historial completo
                  </Button>
                )}
              </Stack>
            </Stack>
          </Paper>

          {/* ===== KPIs del periodo ===== */}
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <DashboardKpi
                label="Visitas registradas"
                value={totals.totalVisitas}
                helper={`${totals.totalDirecto} directo · ${totals.totalDistribuidor} distribuidor`}
                icon={<TourIcon />}
                color={kpiColors.visitas}
                surface={surface}
                border={subtleBorder}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <DashboardKpi
                label="Total clientes visitados"
                value={totals.totalClientesVisitados}
                helper="Clientes directos + leads en acompañamiento"
                icon={<GroupsIcon />}
                color={kpiColors.clientes}
                surface={surface}
                border={subtleBorder}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <DashboardKpi
                label="Días en campo"
                value={totals.totalDiasEnCampo}
                helper="Días únicos acumulados por regional"
                icon={<CalendarMonthIcon />}
                color={kpiColors.dias}
                surface={surface}
                border={subtleBorder}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <DashboardKpi
                label="Gerentes regionales"
                value={totals.totalRegionales}
                helper={`Activos en ${formatMonthLabel(selectedMonth).toLowerCase()}`}
                icon={<SupervisorAccountIcon />}
                color={kpiColors.regionales}
                surface={surface}
                border={subtleBorder}
              />
            </Grid>
          </Grid>

          {/* ===== Gráfica Mensual / Total por Gerente Regional ===== */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2.5, sm: 3.5 },
              borderRadius: 3,
              border: `1px solid ${subtleBorder}`,
              backgroundColor: surfaceChart,
            }}
          >
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              alignItems={{ xs: "flex-start", md: "center" }}
              justifyContent="space-between"
              sx={{ mb: 2.5 }}
            >
              <Box>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      bgcolor: `${barPrimary}20`,
                      color: barPrimary,
                    }}
                  >
                    <BarChartIcon fontSize="small" />
                  </Box>
                  <Box>
                    <Typography
                      variant="h5"
                      fontWeight={800}
                      color="text.primary"
                      sx={{ lineHeight: 1.2 }}
                    >
                      Visitas comerciales
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {metricInfo.label} por gerente regional ·{" "}
                      {formatMonthLabel(selectedMonth)}
                    </Typography>
                  </Box>
                </Stack>
              </Box>

              <Stack
                direction="row"
                spacing={1.5}
                alignItems="center"
                flexWrap="wrap"
                useFlexGap
              >
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={chartMetric}
                  onChange={(_, val) => val && setChartMetric(val)}
                  aria-label="Métrica de gráfica"
                >
                  {Object.entries(METRIC_CONFIG).map(([key, cfg]) => (
                    <ToggleButton
                      key={key}
                      value={key}
                      sx={{ textTransform: "none", fontWeight: 600, px: 1.5 }}
                    >
                      {cfg.shortLabel}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>

                <TextField
                  select
                  size="small"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  sx={{
                    minWidth: 185,
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 2,
                      fontWeight: 600,
                    },
                  }}
                >
                  <MenuItem value="all">Todo el historial</MenuItem>
                  {availableMonths.map((m) => (
                    <MenuItem key={m.value} value={m.value}>
                      {m.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
            </Stack>

            {regionalStats.length === 0 ? (
              <Box
                sx={{
                  py: 8,
                  textAlign: "center",
                  border: `1px dashed ${subtleBorder}`,
                  borderRadius: 2,
                }}
              >
                <Typography color="text.secondary" fontWeight={600}>
                  No hay visitas registradas en{" "}
                  {formatMonthLabel(selectedMonth).toLowerCase()}.
                </Typography>
              </Box>
            ) : (
              <Box sx={{ width: "100%", height: chartHeight }}>
                <Bar
                  key={`${isDark ? "dark" : "light"}-${selectedMonth}-${chartMetric}`}
                  data={chartData}
                  options={chartOptions}
                  plugins={[ChartDataLabels]}
                />
              </Box>
            )}

            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={1}
              sx={{
                mt: 2,
                pt: 1.5,
                borderTop: `1px solid ${subtleBorder}`,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                <Box component="span" fontWeight={700} color="text.primary">
                  {totals.totalVisitas}
                </Box>{" "}
                visitas registradas en el periodo ·{" "}
                <Box component="span" fontWeight={700} color="text.primary">
                  {totals.totalClientesVisitados}
                </Box>{" "}
                clientes visitados ·{" "}
                <Box component="span" fontWeight={700} color="text.primary">
                  {totals.totalDiasEnCampo}
                </Box>{" "}
                días en campo
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {formatMonthLabel(selectedMonth)}
              </Typography>
            </Stack>
          </Paper>

          {/* ===== Tabla Resumen por Gerente Regional ===== */}
          <Paper
            elevation={0}
            sx={{
              borderRadius: 3,
              backgroundColor: surface,
              border: `1px solid ${subtleBorder}`,
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                px: { xs: 2, sm: 3 },
                py: 2,
                display: "flex",
                flexWrap: "wrap",
                gap: 1.5,
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: surfaceElevated,
                borderBottom: `1px solid ${subtleBorder}`,
              }}
            >
              <Box>
                <Typography variant="h6" fontWeight={700} color="text.primary">
                  Resumen por gerente regional
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Totales consolidados sin necesidad de abrir cada reporte PDF (
                  {formatMonthLabel(selectedMonth)})
                </Typography>
              </Box>
              <Chip
                label={`${regionalStats.length} ${regionalStats.length === 1 ? "gerente" : "gerentes"}`}
                size="small"
                variant="outlined"
              />
            </Box>

            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ backgroundColor: tint(0.1) }}>
                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>
                      GERENTE REGIONAL
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1.5 }} align="center">
                      SEGMENTO
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1.5 }} align="center">
                      VISITAS REGISTRADAS
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1.5 }} align="center">
                      DIRECTO / DISTRIBUIDOR
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1.5 }} align="center">
                      DÍAS EN CAMPO
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, py: 1.5 }} align="center">
                      CLIENTES VISITADOS
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {regionalStats.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        align="center"
                        sx={{ py: 4, color: "text.secondary" }}
                      >
                        Sin registros para el periodo seleccionado
                      </TableCell>
                    </TableRow>
                  ) : (
                    <>
                      {regionalStats.map((reg) => (
                        <TableRow
                          key={reg.key}
                          hover
                          sx={{
                            "& td": { borderBottom: `1px solid ${subtleBorder}` },
                          }}
                        >
                          <TableCell sx={{ py: 1.25 }}>
                            <Stack
                              direction="row"
                              spacing={1.5}
                              alignItems="center"
                            >
                              <Avatar
                                sx={{
                                  width: 32,
                                  height: 32,
                                  fontSize: 13,
                                  fontWeight: 700,
                                  bgcolor: "primary.main",
                                }}
                              >
                                {reg.nombre.charAt(0).toUpperCase()}
                              </Avatar>
                              <Box sx={{ minWidth: 0 }}>
                                <Typography
                                  variant="body2"
                                  fontWeight={600}
                                  color="text.primary"
                                >
                                  {reg.nombre}
                                </Typography>
                                {reg.email && (
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    {reg.email}
                                  </Typography>
                                )}
                              </Box>
                            </Stack>
                          </TableCell>
                          <TableCell align="center">
                            <Typography variant="body2" color="text.primary">
                              {reg.segmentos}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Typography
                              variant="body2"
                              fontWeight={700}
                              color="text.primary"
                            >
                              {reg.totalVisitas}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              fontWeight={600}
                            >
                              {reg.visitasDirecto} dir. ·{" "}
                              {reg.visitasDistribuidor} dist.
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              size="small"
                              label={`${reg.diasEnCampo} ${reg.diasEnCampo === 1 ? "día" : "días"}`}
                              color="success"
                              variant="outlined"
                              sx={{ fontWeight: 700 }}
                            />
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              size="small"
                              label={reg.clientesVisitados}
                              color="primary"
                              sx={{ fontWeight: 700, minWidth: 40 }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow
                        sx={{
                          backgroundColor: surfaceElevated,
                          "& td": {
                            fontWeight: 800,
                            py: 1.5,
                            borderBottom: "none",
                          },
                        }}
                      >
                        <TableCell>TOTAL GENERAL</TableCell>
                        <TableCell align="center">—</TableCell>
                        <TableCell align="center">
                          {totals.totalVisitas}
                        </TableCell>
                        <TableCell align="center">
                          {totals.totalDirecto} dir. ·{" "}
                          {totals.totalDistribuidor} dist.
                        </TableCell>
                        <TableCell align="center">
                          {totals.totalDiasEnCampo} días
                        </TableCell>
                        <TableCell align="center">
                          {totals.totalClientesVisitados}
                        </TableCell>
                      </TableRow>
                    </>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* ===== Información de mi cuenta (colapsable abajo) ===== */}
          <Paper
            elevation={0}
            sx={{
              borderRadius: 3,
              backgroundColor: surface,
              border: `1px solid ${subtleBorder}`,
              overflow: "hidden",
            }}
          >
            <Box
              onClick={() => setShowAccount((prev) => !prev)}
              sx={{
                px: 3,
                py: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "pointer",
                userSelect: "none",
                "&:hover": { backgroundColor: p.action.hover },
              }}
            >
              <Box>
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  color="text.primary"
                >
                  Información de mi cuenta
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Datos del usuario autenticado (clic para{" "}
                  {showAccount ? "ocultar" : "mostrar"})
                </Typography>
              </Box>
              <IconButton
                size="small"
                aria-label="Mostrar u ocultar información de cuenta"
                sx={{
                  transform: showAccount ? "rotate(180deg)" : "rotate(0deg)",
                  transition: "transform 0.2s ease",
                }}
              >
                <ExpandMoreIcon />
              </IconButton>
            </Box>

            <Collapse in={showAccount} unmountOnExit>
              <Divider sx={{ borderColor: subtleBorder }} />
              <Box sx={{ p: 3 }}>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                      <Avatar
                        sx={{ bgcolor: tint(0.12), color: "primary.main" }}
                      >
                        <PersonIcon />
                      </Avatar>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Nombre
                        </Typography>
                        <Typography fontWeight={600} color="text.primary">
                          {user?.name || "No disponible"}
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                      <Avatar
                        sx={{ bgcolor: tint(0.12), color: "primary.main" }}
                      >
                        <EmailIcon />
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" color="text.secondary">
                          Correo electrónico
                        </Typography>
                        <Typography
                          fontWeight={600}
                          color="text.primary"
                          sx={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {user?.email || "No disponible"}
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                      <Avatar
                        sx={{ bgcolor: tint(0.12), color: "primary.main" }}
                      >
                        <BadgeIcon />
                      </Avatar>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          No. de colaborador
                        </Typography>
                        <Typography fontWeight={600} color="text.primary">
                          {user?.collaborator_number || "No disponible"}
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                      <Avatar
                        sx={{ bgcolor: tint(0.12), color: "primary.main" }}
                      >
                        <PersonIcon />
                      </Avatar>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Rol
                        </Typography>
                        <Box sx={{ mt: 0.5 }}>
                          <Chip
                            label={getNombreRol(roleId)}
                            size="small"
                            color="primary"
                          />
                        </Box>
                      </Box>
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                      <Avatar
                        sx={{ bgcolor: tint(0.12), color: "primary.main" }}
                      >
                        <LocationOnIcon />
                      </Avatar>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Ubicación
                        </Typography>
                        <Typography fontWeight={600} color="text.primary">
                          {user?.location_name || "No asignada"}
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                      <Avatar
                        sx={{ bgcolor: tint(0.12), color: "primary.main" }}
                      >
                        <BusinessIcon />
                      </Avatar>
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Marca
                        </Typography>
                        <Typography fontWeight={600} color="text.primary">
                          {user?.brand || "No asignada"}
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>

                  <Grid size={12}>
                    <Divider sx={{ mb: 2, borderColor: subtleBorder }} />
                    <Box
                      sx={{ display: "flex", alignItems: "center", gap: 2 }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        Estado de la cuenta:
                      </Typography>
                      <Chip
                        label={getEstado(user?.estado)}
                        color={
                          Number(user?.estado) === 2 ? "success" : "default"
                        }
                        size="small"
                      />
                    </Box>
                  </Grid>
                </Grid>
              </Box>
            </Collapse>
          </Paper>
        </Stack>
      )}
    </Box>
  );
}

export default function Inicio() {
  return (
    <Layout>
      <InicioDashboardContent />
    </Layout>
  );
}
