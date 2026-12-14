import React, { useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Collapse,
  Divider,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";
import InsertChartOutlinedRoundedIcon from "@mui/icons-material/InsertChartOutlinedRounded";
import ShowChartRoundedIcon from "@mui/icons-material/ShowChartRounded";
import PieChartOutlineRoundedIcon from "@mui/icons-material/PieChartOutlineRounded";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
  Filler,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import * as XLSX from "xlsx";
import useThemeTokens from "../../Utils/useThemeTokens";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  ChartTooltip,
  Legend,
  Filler
);

const CHART_PALETTE = [
  { solid: "#0284C7", soft: "rgba(2, 132, 199, 0.78)", fill: "rgba(2, 132, 199, 0.16)" },
  { solid: "#10B981", soft: "rgba(16, 185, 129, 0.78)", fill: "rgba(16, 185, 129, 0.16)" },
  { solid: "#F59E0B", soft: "rgba(245, 158, 11, 0.80)", fill: "rgba(245, 158, 11, 0.16)" },
  { solid: "#6366F1", soft: "rgba(99, 102, 241, 0.78)", fill: "rgba(99, 102, 241, 0.16)" },
  { solid: "#EC4899", soft: "rgba(236, 72, 153, 0.78)", fill: "rgba(236, 72, 153, 0.16)" },
  { solid: "#14B8A6", soft: "rgba(20, 184, 166, 0.78)", fill: "rgba(20, 184, 166, 0.16)" },
  { solid: "#F97316", soft: "rgba(249, 115, 22, 0.80)", fill: "rgba(249, 115, 22, 0.16)" },
  { solid: "#8B5CF6", soft: "rgba(139, 92, 246, 0.78)", fill: "rgba(139, 92, 246, 0.16)" },
];

function parseNumericCell(rawVal) {
  const plain = String(rawVal ?? "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
  if (!plain) return null;

  const match = plain.match(
    /^([+-]?\$?\s*\d[\d,.]*)\s*(?:%|uds\.?|unidades|visitas|clientes|d[ií]as|acuerdos|leads|personas|sesiones|prospectos|registros|eventos)?$/i
  );
  if (!match) return null;

  const numericStr = match[1].replace(/[$,\s]/g, "");
  if (!/^[+-]?\d+(\.\d+)?$/.test(numericStr)) return null;
  const num = Number(numericStr);
  return Number.isFinite(num) ? num : null;
}

function normalizeChartType(rawType) {
  const t = String(rawType || "").toLowerCase().trim();
  if (t === "line" || t === "linea" || t === "tendencia") return "line";
  if (t === "doughnut" || t === "donut" || t === "pie" || t === "pastel" || t === "dona") {
    return "doughnut";
  }
  return "bar";
}

function parseCodeBlockAsChartSpec(fenceHeader, codeLines) {
  const lang = String(fenceHeader || "")
    .replace(/^```+/, "")
    .trim()
    .toLowerCase();
  const rawBody = codeLines.join("\n").trim();
  if (!rawBody) return null;

  // 1. Bloque JSON explícito ```chart o JSON con { labels, datasets }
  if (
    lang === "chart" ||
    lang === "chartjs" ||
    lang === "json-chart" ||
    ((lang === "json" || lang === "") &&
      rawBody.startsWith("{") &&
      rawBody.includes('"labels"') &&
      rawBody.includes('"datasets"'))
  ) {
    try {
      const sanitized = rawBody.replace(/,\s*([\]}])/g, "$1");
      const parsed = JSON.parse(sanitized);
      if (
        Array.isArray(parsed?.labels) &&
        parsed.labels.length >= 1 &&
        Array.isArray(parsed?.datasets) &&
        parsed.datasets.length >= 1
      ) {
        const metrics = parsed.datasets
          .slice(0, 4)
          .map((ds, idx) => ({
            label: String(ds?.label || `Serie ${idx + 1}`),
            values: Array.isArray(ds?.data)
              ? ds.data.map((v) => {
                  const n = Number(String(v ?? "0").replace(/[$,%\s]/g, ""));
                  return Number.isFinite(n) ? n : 0;
                })
              : [],
          }))
          .filter((m) => m.values.length > 0);

        if (metrics.length > 0) {
          return {
            title: String(parsed.title || "Gráfica Interactiva"),
            labels: parsed.labels.map((l) => String(l ?? "")),
            metrics,
            defaultType: normalizeChartType(parsed.type),
          };
        }
      }
    } catch {
      /* Si el JSON fallara, intentar rescate ASCII abajo */
    }
  }

  // 2. Rescate automático de gráficas ASCII de barras (ej. "[Acuerdos Vencidos] =====> 179")
  const nonEmptyLines = codeLines
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (nonEmptyLines.length >= 2 && nonEmptyLines.length <= 16) {
    const asciiRegex =
      /^\[?([^\]|=\-─█▓▒#*>]+?)\]?\s*[:|]?\s*(?:[=\-─█▓▒#*]+>?\s*|>+\s*)([+-]?\d[\d,.]*)\s*%?\s*$/;
    const extracted = [];
    for (const line of nonEmptyLines) {
      const m = line.match(asciiRegex);
      if (m) {
        const label = m[1].trim();
        const val = Number(m[2].replace(/,/g, ""));
        if (label && Number.isFinite(val)) {
          extracted.push({ label, val });
        }
      }
    }

    if (
      extracted.length >= 2 &&
      extracted.length >= Math.ceil(nonEmptyLines.length * 0.75)
    ) {
      return {
        title: "Visualización Comercial Interactiva",
        labels: extracted.map((e) => e.label),
        metrics: [
          {
            label: "Total",
            values: extracted.map((e) => e.val),
          },
        ],
        defaultType: "bar",
      };
    }
  }

  return null;
}

function StandaloneChartCard({ spec }) {
  const { isDark, surface, surfaceElevated, subtleBorder } = useThemeTokens();
  const chartRef = useRef(null);
  const [chartType, setChartType] = useState(spec.defaultType || "bar");

  const handleDownloadChartImage = () => {
    const chartInstance = chartRef.current;
    if (!chartInstance || typeof chartInstance.toBase64Image !== "function") {
      return;
    }
    const url = chartInstance.toBase64Image("image/png", 1);
    const link = document.createElement("a");
    const dateTag = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `Grafica_Asistente_IA_${dateTag}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportChartExcel = () => {
    const dataObjects = spec.labels.map((lbl, rowIdx) => {
      const obj = { Categoría: lbl };
      spec.metrics.forEach((m) => {
        obj[m.label] = m.values[rowIdx] ?? 0;
      });
      return obj;
    });
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(dataObjects);
    XLSX.utils.book_append_sheet(wb, ws, "Datos Gráfica");
    const dateTag = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `Datos_Grafica_IA_${dateTag}.xlsx`);
  };

  const chartData = useMemo(() => {
    if (chartType === "doughnut") {
      const primaryMetric = spec.metrics[0];
      return {
        labels: spec.labels,
        datasets: [
          {
            label: primaryMetric.label,
            data: primaryMetric.values,
            backgroundColor: spec.labels.map(
              (_, i) => CHART_PALETTE[i % CHART_PALETTE.length].soft
            ),
            borderColor: spec.labels.map(
              (_, i) => CHART_PALETTE[i % CHART_PALETTE.length].solid
            ),
            borderWidth: 1.5,
          },
        ],
      };
    }

    return {
      labels: spec.labels,
      datasets: spec.metrics.map((m, idx) => {
        const pal = CHART_PALETTE[idx % CHART_PALETTE.length];
        return {
          label: m.label,
          data: m.values,
          backgroundColor: chartType === "line" ? pal.fill : pal.soft,
          borderColor: pal.solid,
          borderWidth: 2,
          borderRadius: chartType === "bar" ? 6 : 0,
          tension: 0.32,
          fill: chartType === "line" && idx === 0,
          pointRadius: 3.5,
        };
      }),
    };
  }, [spec, chartType]);

  const chartOptions = useMemo(() => {
    const textColor = isDark ? "#CBD5E1" : "#334155";
    const gridColor = isDark
      ? "rgba(148, 163, 184, 0.14)"
      : "rgba(15, 23, 42, 0.07)";

    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        datalabels: { display: false },
        legend: {
          display: true,
          position: "top",
          labels: {
            color: textColor,
            boxWidth: 12,
            font: { size: 11, weight: "600" },
          },
        },
        tooltip: { enabled: true },
      },
      ...(chartType !== "doughnut"
        ? {
            scales: {
              x: {
                ticks: { color: textColor, font: { size: 11 } },
                grid: { display: false },
              },
              y: {
                beginAtZero: true,
                ticks: { color: textColor, font: { size: 11 } },
                grid: { color: gridColor },
              },
            },
          }
        : {}),
    };
  }, [isDark, chartType]);

  return (
    <Paper
      elevation={0}
      sx={{
        my: 1.5,
        borderRadius: 2.5,
        overflow: "hidden",
        border: `1px solid ${subtleBorder}`,
        backgroundColor: surface,
      }}
    >
      <Box
        sx={{
          px: 1.75,
          py: 0.9,
          backgroundColor: surfaceElevated,
          borderBottom: `1px solid ${subtleBorder}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Stack direction="row" spacing={0.85} alignItems="center">
          <InsertChartOutlinedRoundedIcon
            sx={{ fontSize: 17, color: "primary.main" }}
          />
          <Typography variant="caption" fontWeight={800} color="text.primary">
            {spec.title || "Gráfica Interactiva"}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={chartType}
            onChange={(_, next) => {
              if (next) setChartType(next);
            }}
            sx={{
              "& .MuiToggleButton-root": {
                py: 0.2,
                px: 0.9,
                fontSize: "0.69rem",
                fontWeight: 700,
                textTransform: "none",
              },
            }}
          >
            <ToggleButton value="bar">
              <InsertChartOutlinedRoundedIcon sx={{ fontSize: 13, mr: 0.35 }} />
              Barras
            </ToggleButton>
            <ToggleButton value="line">
              <ShowChartRoundedIcon sx={{ fontSize: 13, mr: 0.35 }} />
              Tendencia
            </ToggleButton>
            <ToggleButton value="doughnut">
              <PieChartOutlineRoundedIcon sx={{ fontSize: 13, mr: 0.35 }} />
              Dona
            </ToggleButton>
          </ToggleButtonGroup>

          <Tooltip title="Descargar imagen PNG de la gráfica">
            <Button
              size="small"
              variant="outlined"
              onClick={handleDownloadChartImage}
              startIcon={<ImageOutlinedIcon sx={{ fontSize: 14 }} />}
              sx={{
                py: 0.18,
                px: 0.95,
                borderRadius: 1.5,
                fontSize: "0.71rem",
                textTransform: "none",
                fontWeight: 700,
              }}
            >
              PNG
            </Button>
          </Tooltip>

          <Tooltip title="Descargar datos de esta gráfica en Excel (.xlsx)">
            <Button
              size="small"
              variant="outlined"
              color="success"
              onClick={handleExportChartExcel}
              startIcon={<FileDownloadOutlinedIcon sx={{ fontSize: 14 }} />}
              sx={{
                py: 0.18,
                px: 0.95,
                borderRadius: 1.5,
                fontSize: "0.71rem",
                textTransform: "none",
                fontWeight: 700,
              }}
            >
              Excel
            </Button>
          </Tooltip>
        </Stack>
      </Box>

      <Box
        sx={{
          p: 2,
          height: 255,
          position: "relative",
          backgroundColor: isDark
            ? "rgba(15, 23, 42, 0.32)"
            : "rgba(248, 250, 252, 0.7)",
        }}
      >
        {chartType === "bar" && (
          <Bar ref={chartRef} data={chartData} options={chartOptions} />
        )}
        {chartType === "line" && (
          <Line ref={chartRef} data={chartData} options={chartOptions} />
        )}
        {chartType === "doughnut" && (
          <Doughnut ref={chartRef} data={chartData} options={chartOptions} />
        )}
      </Box>
    </Paper>
  );
}

function buildChartSpec(cleanHeaders, rows) {
  if (!Array.isArray(cleanHeaders) || cleanHeaders.length < 2 || !Array.isArray(rows)) {
    return null;
  }

  // Excluir filas de Total / Subtotal para no distorsionar la escala visual
  const dataRows = rows.filter((r) => {
    const first = String(r[0] ?? "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .trim();
    return !/^(total|subtotal)\b/i.test(first);
  });

  if (dataRows.length < 2 || dataRows.length > 18) {
    return null;
  }

  const isIdLikeHeader = (h) =>
    /^(id|folio|#|\bvisita\b|acuerdo\s*#|tel[eé]fono|celular|correo|email)$/i.test(
      String(h || "").trim()
    );

  // Elegir columna de etiquetas (eje X): si la col 0 es un ID (#12), usar la col 1
  let labelColIdx = 0;
  if (
    cleanHeaders.length >= 3 &&
    (isIdLikeHeader(cleanHeaders[0]) ||
      (dataRows.every((r) => /^#?\d+$/.test(String(r[0] ?? "").trim())) &&
        !/^(a[ñn]o|year|mes|periodo)$/i.test(cleanHeaders[0])))
  ) {
    labelColIdx = 1;
  }

  // Detectar columnas métricas graficables
  const metricCols = [];
  cleanHeaders.forEach((hdr, idx) => {
    if (idx === labelColIdx) return;
    if (isIdLikeHeader(hdr)) return;
    if (/^(a[ñn]o|year|tel|fecha|compromiso)$/i.test(hdr.trim())) return;

    const parsedVals = dataRows.map((r) => parseNumericCell(r[idx]));
    const validCount = parsedVals.filter((v) => v !== null).length;
    const hasNonZero = parsedVals.some((v) => v !== null && v !== 0);

    if (validCount / dataRows.length >= 0.75 && hasNonZero) {
      metricCols.push({
        colIdx: idx,
        label: hdr,
        values: parsedVals.map((v) => v ?? 0),
      });
    }
  });

  if (metricCols.length === 0) {
    return null;
  }

  const labels = dataRows.map((r, i) => {
    const raw = String(r[labelColIdx] ?? "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .trim();
    if (!raw) return `Fila ${i + 1}`;
    return raw.length > 26 ? `${raw.slice(0, 24)}…` : raw;
  });

  const labelHeader = String(cleanHeaders[labelColIdx] || "");
  const isTemporal = /^(a[ñn]o|year|mes|periodo|fecha)/i.test(labelHeader);
  const defaultType = isTemporal ? "line" : "bar";
  const autoOpen = dataRows.length <= 10 && cleanHeaders.length <= 6;

  return {
    labels,
    metrics: metricCols.slice(0, 3),
    defaultType,
    autoOpen,
  };
}

const stripMarkdownFormatting = (str) =>
  String(str ?? "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();

const splitPipeCells = (line) => {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((c) => c.trim());
};

const isTableSeparatorLine = (line) => {
  const trimmed = line.trim();
  if (!trimmed.includes("|") || !trimmed.includes("-")) return false;
  const cells = splitPipeCells(trimmed);
  return (
    cells.length >= 2 &&
    cells.every((cell) => /^:?-{2,}:?$/.test(cell.trim()))
  );
};

const isPotentialTableRow = (line) => {
  const trimmed = line.trim();
  if (!trimmed.startsWith("|")) return false;
  return splitPipeCells(trimmed).length >= 2;
};

function MarkdownTableCard({ headers, alignments, rows, renderInline, onOpenVisit }) {
  const { isDark, tint, surface, surfaceElevated, subtleBorder } =
    useThemeTokens();
  const [copied, setCopied] = useState(false);
  const chartRef = useRef(null);

  const cleanHeaders = useMemo(
    () => headers.map(stripMarkdownFormatting),
    [headers]
  );

  const chartSpec = useMemo(
    () => buildChartSpec(cleanHeaders, rows),
    [cleanHeaders, rows]
  );

  const [showChart, setShowChart] = useState(() =>
    Boolean(chartSpec?.autoOpen)
  );
  const [chartType, setChartType] = useState(
    () => chartSpec?.defaultType || "bar"
  );

  const handleDownloadChartImage = () => {
    const chartInstance = chartRef.current;
    if (!chartInstance || typeof chartInstance.toBase64Image !== "function") {
      return;
    }
    const url = chartInstance.toBase64Image("image/png", 1);
    const link = document.createElement("a");
    const dateTag = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `Grafica_Asistente_IA_${dateTag}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const chartData = useMemo(() => {
    if (!chartSpec) return null;

    if (chartType === "doughnut") {
      const primaryMetric = chartSpec.metrics[0];
      return {
        labels: chartSpec.labels,
        datasets: [
          {
            label: primaryMetric.label,
            data: primaryMetric.values,
            backgroundColor: chartSpec.labels.map(
              (_, i) => CHART_PALETTE[i % CHART_PALETTE.length].soft
            ),
            borderColor: chartSpec.labels.map(
              (_, i) => CHART_PALETTE[i % CHART_PALETTE.length].solid
            ),
            borderWidth: 1.5,
          },
        ],
      };
    }

    return {
      labels: chartSpec.labels,
      datasets: chartSpec.metrics.map((m, idx) => {
        const pal = CHART_PALETTE[idx % CHART_PALETTE.length];
        return {
          label: m.label,
          data: m.values,
          backgroundColor: chartType === "line" ? pal.fill : pal.soft,
          borderColor: pal.solid,
          borderWidth: 2,
          borderRadius: chartType === "bar" ? 6 : 0,
          tension: 0.32,
          fill: chartType === "line" && idx === 0,
          pointRadius: 3.5,
        };
      }),
    };
  }, [chartSpec, chartType]);

  const chartOptions = useMemo(() => {
    const textColor = isDark ? "#CBD5E1" : "#334155";
    const gridColor = isDark
      ? "rgba(148, 163, 184, 0.14)"
      : "rgba(15, 23, 42, 0.07)";

    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        datalabels: { display: false },
        legend: {
          display: true,
          position: "top",
          labels: {
            color: textColor,
            boxWidth: 12,
            font: { size: 11, weight: "600" },
          },
        },
        tooltip: {
          enabled: true,
        },
      },
      ...(chartType !== "doughnut"
        ? {
            scales: {
              x: {
                ticks: { color: textColor, font: { size: 11 } },
                grid: { display: false },
              },
              y: {
                beginAtZero: true,
                ticks: { color: textColor, font: { size: 11 } },
                grid: { color: gridColor },
              },
            },
          }
        : {}),
    };
  }, [isDark, chartType]);

  const resolvedAlignments = headers.map((headerText, colIdx) => {
    const explicit = alignments[colIdx];
    if (explicit === "center" || explicit === "right") return explicit;
    if (colIdx === 0) return "left";

    const nonEmptyCells = rows
      .map((r) => stripMarkdownFormatting(r[colIdx] ?? ""))
      .filter(Boolean);
    if (nonEmptyCells.length === 0) return "left";

    const numericCount = nonEmptyCells.filter((val) =>
      /^[+-]?\$?\d[\d,.]*%?$/.test(val)
    ).length;

    return numericCount / nonEmptyCells.length >= 0.75 ? "center" : "left";
  });

  const handleCopyTable = async () => {
    try {
      const tsvLines = [
        cleanHeaders.join("\t"),
        ...rows.map((r) =>
          headers.map((_, i) => stripMarkdownFormatting(r[i] ?? "")).join("\t")
        ),
      ];
      await navigator.clipboard.writeText(tsvLines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* portapapeles no disponible */
    }
  };

  const handleExportExcel = () => {
    const dataObjects = rows.map((r) => {
      const obj = {};
      cleanHeaders.forEach((h, idx) => {
        const raw = stripMarkdownFormatting(r[idx] ?? "");
        const normalizedNum = raw.replace(/,/g, "");
        if (/^-?\d+(\.\d+)?$/.test(normalizedNum)) {
          obj[h] = Number(normalizedNum);
        } else {
          obj[h] = raw;
        }
      });
      return obj;
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(dataObjects, { header: cleanHeaders });
    ws["!cols"] = cleanHeaders.map((h) => {
      const maxLen = dataObjects.reduce(
        (acc, row) => Math.max(acc, String(row[h] ?? "").length),
        h.length
      );
      return { wch: Math.min(Math.max(maxLen + 4, 14), 48) };
    });

    XLSX.utils.book_append_sheet(wb, ws, "Consulta IA");
    const now = new Date();
    const datePart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    XLSX.writeFile(wb, `Reporte_Asistente_IA_${datePart}.xlsx`);
  };

  const renderCellContent = (cellValue, colIdx, rowKey, isSummaryRow) => {
    const plain = stripMarkdownFormatting(cellValue);

    // Chips semánticos para estados de acuerdos
    const lower = plain.toLowerCase();
    if (lower === "vencido" || lower === "vencidos") {
      return (
        <Chip
          size="small"
          color="error"
          variant={isDark ? "outlined" : "filled"}
          label={plain}
          sx={{ height: 22, fontSize: "0.72rem", fontWeight: 700 }}
        />
      );
    }
    if (lower === "pendiente" || lower === "pendiente vigente") {
      return (
        <Chip
          size="small"
          color="warning"
          variant="outlined"
          label={plain}
          sx={{ height: 22, fontSize: "0.72rem", fontWeight: 700 }}
        />
      );
    }
    if (lower === "completado" || lower === "completados") {
      return (
        <Chip
          size="small"
          color="success"
          variant="outlined"
          label={plain}
          sx={{ height: 22, fontSize: "0.72rem", fontWeight: 700 }}
        />
      );
    }
    if (lower === "cancelado" || lower === "cancelados") {
      return (
        <Chip
          size="small"
          variant="outlined"
          label={plain}
          sx={{ height: 22, fontSize: "0.72rem", fontWeight: 600 }}
        />
      );
    }

    // Si la columna es de ID/Visita y viene "#234" o "234"
    const headerLower = (cleanHeaders[colIdx] || "").toLowerCase();
    if (
      onOpenVisit &&
      (headerLower.includes("visita") || headerLower === "id" || headerLower === "folio") &&
      /^#?\d+$/.test(plain)
    ) {
      const idNum = Number(plain.replace("#", ""));
      if (idNum > 0) {
        return (
          <Link
            component="button"
            type="button"
            underline="hover"
            onClick={() => onOpenVisit(idNum)}
            sx={{ fontWeight: 700, cursor: "pointer" }}
          >
            #{idNum}
          </Link>
        );
      }
    }

    const rendered = renderInline(cellValue, `${rowKey}-c${colIdx}`);
    return isSummaryRow ? (
      <Box component="span" sx={{ fontWeight: 800 }}>
        {rendered}
      </Box>
    ) : (
      rendered
    );
  };

  return (
    <Paper
      elevation={0}
      sx={{
        my: 1.5,
        borderRadius: 2.5,
        overflow: "hidden",
        border: `1px solid ${subtleBorder}`,
        backgroundColor: surface,
      }}
    >
      {/* Barra de acciones de la tabla */}
      <Box
        sx={{
          px: 1.75,
          py: 0.85,
          backgroundColor: surfaceElevated,
          borderBottom: `1px solid ${subtleBorder}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Stack direction="row" spacing={0.85} alignItems="center">
          <TableChartOutlinedIcon
            sx={{ fontSize: 16, color: "primary.main" }}
          />
          <Typography
            variant="caption"
            fontWeight={700}
            color="text.secondary"
          >
            {rows.length} {rows.length === 1 ? "registro" : "registros"}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
          {chartSpec && (
            <Tooltip
              title={
                showChart
                  ? "Ocultar visualización gráfica"
                  : "Visualizar estos datos en gráfica interactiva"
              }
            >
              <Button
                size="small"
                variant={showChart ? "contained" : "outlined"}
                color="primary"
                onClick={() => setShowChart((prev) => !prev)}
                startIcon={
                  <InsertChartOutlinedRoundedIcon sx={{ fontSize: 15 }} />
                }
                sx={{
                  py: 0.2,
                  px: 1.05,
                  borderRadius: 1.5,
                  fontSize: "0.73rem",
                  textTransform: "none",
                  fontWeight: 700,
                }}
              >
                {showChart ? "Ocultar gráfica" : "Gráfica"}
              </Button>
            </Tooltip>
          )}

          <Tooltip title="Copiar tabla para pegar en Excel o correo">
            <Button
              size="small"
              variant="text"
              color={copied ? "success" : "inherit"}
              onClick={handleCopyTable}
              startIcon={
                copied ? (
                  <CheckRoundedIcon sx={{ fontSize: 14 }} />
                ) : (
                  <ContentCopyRoundedIcon sx={{ fontSize: 14 }} />
                )
              }
              sx={{
                py: 0.25,
                px: 1,
                minWidth: 0,
                fontSize: "0.73rem",
                textTransform: "none",
                fontWeight: 600,
                color: copied ? "success.main" : "text.secondary",
              }}
            >
              {copied ? "Copiada" : "Copiar"}
            </Button>
          </Tooltip>

          <Tooltip title="Descargar esta tabla en Excel (.xlsx)">
            <Button
              size="small"
              variant="outlined"
              color="success"
              onClick={handleExportExcel}
              startIcon={<FileDownloadOutlinedIcon sx={{ fontSize: 15 }} />}
              sx={{
                py: 0.2,
                px: 1.1,
                borderRadius: 1.5,
                fontSize: "0.73rem",
                textTransform: "none",
                fontWeight: 700,
              }}
            >
              Excel
            </Button>
          </Tooltip>
        </Stack>
      </Box>

      {/* Panel de Gráfica Interactiva Automática (Barras / Líneas / Dona + PNG) */}
      {chartSpec && chartData && (
        <Collapse in={showChart}>
          <Box
            sx={{
              px: 2,
              py: 1.5,
              borderBottom: `1px solid ${subtleBorder}`,
              backgroundColor: isDark
                ? "rgba(15, 23, 42, 0.38)"
                : "rgba(248, 250, 252, 0.85)",
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              sx={{ mb: 1 }}
            >
              <ToggleButtonGroup
                size="small"
                exclusive
                value={chartType}
                onChange={(_, next) => {
                  if (next) setChartType(next);
                }}
                sx={{
                  "& .MuiToggleButton-root": {
                    py: 0.25,
                    px: 1,
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    textTransform: "none",
                  },
                }}
              >
                <ToggleButton value="bar">
                  <InsertChartOutlinedRoundedIcon
                    sx={{ fontSize: 14, mr: 0.4 }}
                  />
                  Barras
                </ToggleButton>
                <ToggleButton value="line">
                  <ShowChartRoundedIcon sx={{ fontSize: 14, mr: 0.4 }} />
                  Tendencia
                </ToggleButton>
                <ToggleButton value="doughnut">
                  <PieChartOutlineRoundedIcon sx={{ fontSize: 14, mr: 0.4 }} />
                  Distribución
                </ToggleButton>
              </ToggleButtonGroup>

              <Tooltip title="Descargar gráfica como imagen PNG para reportes o presentaciones">
                <Button
                  size="small"
                  variant="text"
                  onClick={handleDownloadChartImage}
                  startIcon={<ImageOutlinedIcon sx={{ fontSize: 15 }} />}
                  sx={{
                    py: 0.2,
                    px: 0.9,
                    fontSize: "0.72rem",
                    textTransform: "none",
                    fontWeight: 600,
                  }}
                >
                  PNG
                </Button>
              </Tooltip>
            </Stack>

            <Box sx={{ height: 235, position: "relative" }}>
              {chartType === "bar" && (
                <Bar ref={chartRef} data={chartData} options={chartOptions} />
              )}
              {chartType === "line" && (
                <Line ref={chartRef} data={chartData} options={chartOptions} />
              )}
              {chartType === "doughnut" && (
                <Doughnut
                  ref={chartRef}
                  data={chartData}
                  options={chartOptions}
                />
              )}
            </Box>
          </Box>
        </Collapse>
      )}

      <TableContainer sx={{ maxWidth: "100%", overflowX: "auto" }}>
        <Table size="small" sx={{ minWidth: 420 }}>
          <TableHead>
            <TableRow
              sx={{
                backgroundColor: isDark
                  ? "rgba(56, 189, 248, 0.12)"
                  : "rgba(2, 132, 199, 0.08)",
              }}
            >
              {headers.map((headerCell, idx) => (
                <TableCell
                  key={`th-${idx}`}
                  align={resolvedAlignments[idx]}
                  sx={{
                    fontWeight: 800,
                    fontSize: "0.77rem",
                    color: "text.primary",
                    whiteSpace: "nowrap",
                    py: 1.1,
                    px: 1.5,
                    borderBottom: `2px solid ${subtleBorder}`,
                  }}
                >
                  {stripMarkdownFormatting(headerCell)}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>

          <TableBody>
            {rows.map((rowCells, rIdx) => {
              const firstPlain = stripMarkdownFormatting(rowCells[0] ?? "");
              const isSummaryRow = /^(total|subtotal)\b/i.test(firstPlain);

              return (
                <TableRow
                  key={`tr-${rIdx}`}
                  hover={!isSummaryRow}
                  sx={{
                    backgroundColor: isSummaryRow
                      ? tint(0.1)
                      : rIdx % 2 === 1
                        ? isDark
                          ? "rgba(255, 255, 255, 0.02)"
                          : "rgba(15, 23, 42, 0.018)"
                        : "transparent",
                    "& td": {
                      borderBottom: `1px solid ${subtleBorder}`,
                      ...(isSummaryRow && {
                        borderTop: `2px solid ${subtleBorder}`,
                        fontWeight: 800,
                      }),
                    },
                    "&:last-child td": {
                      borderBottom: "none",
                    },
                  }}
                >
                  {headers.map((_, cIdx) => (
                    <TableCell
                      key={`td-${rIdx}-${cIdx}`}
                      align={resolvedAlignments[cIdx]}
                      sx={{
                        fontSize: "0.81rem",
                        py: 0.95,
                        px: 1.5,
                        color: "text.primary",
                        whiteSpace:
                          cIdx === 0 ||
                          String(rowCells[cIdx] ?? "").length > 36
                            ? "normal"
                            : "nowrap",
                      }}
                    >
                      {renderCellContent(
                        rowCells[cIdx] ?? "",
                        cIdx,
                        `r${rIdx}`,
                        isSummaryRow
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}

/**
 * Renderiza texto enriquecido Markdown (tablas GFM con exportación a Excel, divisores,
 * encabezados, listas ordenadas/viñetas, bloques de código, citas y enlaces "Visita #ID").
 */
export default function MarkdownContent({ content, onOpenVisit }) {
  const { isDark, subtleBorder } = useThemeTokens();
  const lines = String(content || "").split(/\r?\n/);

  const renderInline = (text, keyPrefix) => {
    if (!text) return null;

    const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\bVisita\s*#?\d+\b)/gi;
    const parts = String(text).split(pattern);

    return parts.map((part, idx) => {
      if (!part) return null;
      const key = `${keyPrefix}-${idx}`;

      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        const inner = part.slice(2, -2);
        const visitMatch = inner.match(/^Visita\s*#?(\d+)$/i);
        if (visitMatch && onOpenVisit) {
          return (
            <Link
              key={key}
              component="button"
              type="button"
              underline="hover"
              onClick={() => onOpenVisit(Number(visitMatch[1]))}
              sx={{
                fontWeight: 800,
                verticalAlign: "baseline",
                cursor: "pointer",
              }}
            >
              {inner}
            </Link>
          );
        }
        return (
          <Box component="strong" key={key} sx={{ fontWeight: 700 }}>
            {renderInline(inner, `${key}-b`)}
          </Box>
        );
      }

      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return (
          <Box
            component="code"
            key={key}
            sx={{
              px: 0.7,
              py: 0.15,
              borderRadius: 1,
              fontSize: "0.84em",
              fontFamily: "monospace",
              bgcolor: "action.hover",
            }}
          >
            {part.slice(1, -1)}
          </Box>
        );
      }

      const visitRef = part.match(/^Visita\s*#?(\d+)$/i);
      if (visitRef && onOpenVisit) {
        return (
          <Link
            key={key}
            component="button"
            type="button"
            underline="hover"
            onClick={() => onOpenVisit(Number(visitRef[1]))}
            sx={{
              fontWeight: 700,
              verticalAlign: "baseline",
              cursor: "pointer",
            }}
          >
            {part}
          </Link>
        );
      }

      return <React.Fragment key={key}>{part}</React.Fragment>;
    });
  };

  const elements = [];
  let listItems = [];
  let listType = "ul";

  const flushList = (key) => {
    if (listItems.length === 0) return;
    elements.push(
      <Box
        component={listType}
        key={`${listType}-${key}`}
        sx={{
          pl: 2.75,
          my: 0.85,
          "& li": { mb: 0.55, lineHeight: 1.6 },
        }}
      >
        {listItems}
      </Box>
    );
    listItems = [];
  };

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (trimmed === "") {
      flushList(i);
      i++;
      continue;
    }

    // 1. Bloques de código ``` ... ``` (incluyendo gráficas JSON nativas ```chart y conversión automática de gráficas ASCII)
    if (trimmed.startsWith("```")) {
      flushList(i);
      const fenceHeader = trimmed;
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;

      const parsedChartSpec = parseCodeBlockAsChartSpec(fenceHeader, codeLines);
      if (parsedChartSpec) {
        elements.push(
          <StandaloneChartCard key={`chart-card-${i}`} spec={parsedChartSpec} />
        );
        continue;
      }

      elements.push(
        <Box
          component="pre"
          key={`code-${i}`}
          sx={{
            p: 1.5,
            my: 1.25,
            borderRadius: 2,
            overflowX: "auto",
            fontSize: "0.8rem",
            fontFamily: "monospace",
            backgroundColor: isDark ? "#0F172A" : "#F1F5F9",
            border: `1px solid ${subtleBorder}`,
          }}
        >
          {codeLines.join("\n")}
        </Box>
      );
      continue;
    }

    // 2. Tablas Markdown GFM (soporta líneas en blanco accidentales entre filas)
    if (isPotentialTableRow(trimmed)) {
      let nextIdx = i + 1;
      while (nextIdx < lines.length && lines[nextIdx].trim() === "") {
        nextIdx++;
      }

      if (nextIdx < lines.length && isTableSeparatorLine(lines[nextIdx])) {
        flushList(i);
        const headerCells = splitPipeCells(trimmed);
        const sepCells = splitPipeCells(lines[nextIdx].trim());
        const alignments = sepCells.map((c) => {
          const s = c.trim();
          if (s.startsWith(":") && s.endsWith(":")) return "center";
          if (s.endsWith(":")) return "right";
          return "left";
        });

        const bodyRows = [];
        let cursor = nextIdx + 1;
        while (cursor < lines.length) {
          const candidate = lines[cursor].trim();
          if (candidate === "") {
            // Si después de una línea vacía sigue otra fila de tabla, continuamos la tabla
            let peek = cursor + 1;
            while (peek < lines.length && lines[peek].trim() === "") peek++;
            if (
              peek < lines.length &&
              isPotentialTableRow(lines[peek]) &&
              !(peek + 1 < lines.length && isTableSeparatorLine(lines[peek + 1]))
            ) {
              cursor = peek;
              continue;
            }
            break;
          }
          if (!isPotentialTableRow(candidate)) break;
          if (!isTableSeparatorLine(candidate)) {
            bodyRows.push(splitPipeCells(candidate));
          }
          cursor++;
        }

        elements.push(
          <MarkdownTableCard
            key={`tbl-${i}`}
            headers={headerCells}
            alignments={alignments}
            rows={bodyRows}
            renderInline={renderInline}
            onOpenVisit={onOpenVisit}
          />
        );
        i = cursor;
        continue;
      }
    }

    // 3. Divisor horizontal (---, ***, ___)
    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushList(i);
      elements.push(
        <Divider
          key={`hr-${i}`}
          sx={{ my: 1.75, borderColor: subtleBorder }}
        />
      );
      i++;
      continue;
    }

    // 4. Listas con viñetas (-, *, •) o numeradas (1.)
    const orderedMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    const unorderedMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (orderedMatch || unorderedMatch) {
      const targetType = orderedMatch ? "ol" : "ul";
      if (listItems.length > 0 && listType !== targetType) {
        flushList(i);
      }
      listType = targetType;
      const itemText = orderedMatch ? orderedMatch[1] : unorderedMatch[1];
      listItems.push(
        <Typography component="li" variant="body2" key={`li-${i}`}>
          {renderInline(itemText, `li-${i}`)}
        </Typography>
      );
      i++;
      continue;
    }

    flushList(i);

    // 5. Encabezados (#, ##, ###, ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      elements.push(
        <Typography
          key={`h-${i}`}
          variant={level <= 2 ? "subtitle1" : "subtitle2"}
          fontWeight={800}
          sx={{
            mt: elements.length === 0 ? 0 : 1.75,
            mb: 0.65,
            color: "text.primary",
          }}
        >
          {renderInline(headingMatch[2], `h-${i}`)}
        </Typography>
      );
      i++;
      continue;
    }

    // 6. Citas / Alertas (> ...)
    if (trimmed.startsWith(">")) {
      const quoteText = trimmed.replace(/^>\s?/, "");
      elements.push(
        <Box
          key={`q-${i}`}
          sx={{
            borderLeft: "3px solid",
            borderColor: "primary.main",
            bgcolor: "action.hover",
            px: 1.75,
            py: 1,
            my: 1,
            borderRadius: "0 8px 8px 0",
          }}
        >
          <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
            {renderInline(quoteText, `q-${i}`)}
          </Typography>
        </Box>
      );
      i++;
      continue;
    }

    // 7. Párrafo normal
    elements.push(
      <Typography
        key={`p-${i}`}
        variant="body2"
        sx={{ mb: 0.9, lineHeight: 1.65, "&:last-child": { mb: 0 } }}
      >
        {renderInline(trimmed, `p-${i}`)}
      </Typography>
    );
    i++;
  }

  flushList("end");

  return <Box>{elements}</Box>;
}
