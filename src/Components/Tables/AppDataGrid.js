import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Collapse,
  Divider,
  IconButton,
  InputAdornment,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import FilterListIcon from "@mui/icons-material/FilterList";
import FilterAltOffIcon from "@mui/icons-material/FilterAltOff";
import ViewColumnIcon from "@mui/icons-material/ViewColumn";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import PrintIcon from "@mui/icons-material/Print";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import ViewHeadlineIcon from "@mui/icons-material/ViewHeadline";
import TableRowsIcon from "@mui/icons-material/TableRows";
import ViewStreamIcon from "@mui/icons-material/ViewStream";
import FitScreenIcon from "@mui/icons-material/FitScreen";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import GridViewIcon from "@mui/icons-material/GridView";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import {
  DataGrid,
  useGridApiRef,
  gridFilteredSortedRowIdsSelector,
  gridVisibleColumnDefinitionsSelector,
} from "@mui/x-data-grid";
import { esES } from "@mui/x-data-grid/locales";
import * as XLSX from "xlsx";
import { dateFormatter } from "../../Utils/dateFormatter";
import useThemeTokens from "../../Utils/useThemeTokens";

const STORAGE_PREFIX = "reportes_tabla_prefs_";

const loadPrefs = (tableId) => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_PREFIX + tableId)) || {};
  } catch {
    return {};
  }
};

const savePrefs = (tableId, prefs) => {
  try {
    localStorage.setItem(STORAGE_PREFIX + tableId, JSON.stringify(prefs));
  } catch {
    /* almacenamiento no disponible */
  }
};

const normalizeText = (val) =>
  String(val ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const escapeHtml = (val) =>
  String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const optionOf = (o) => ({
  value: typeof o === "object" && o !== null ? o.value : o,
  label: typeof o === "object" && o !== null ? o.label : String(o),
});

const getRawValue = (row, col, apiRef) => {
  if (!row || !col) return "";
  if (typeof col.valueGetter === "function") {
    try {
      return col.valueGetter(row[col.field], row, col, apiRef);
    } catch {
      return row[col.field];
    }
  }
  return row[col.field];
};

const getDisplayValue = (row, col, apiRef) => {
  const raw = getRawValue(row, col, apiRef);
  if (raw === null || raw === undefined) return "";
  if (col.type === "singleSelect" && Array.isArray(col.valueOptions)) {
    const match = col.valueOptions
      .map(optionOf)
      .find((x) => String(x.value) === String(raw));
    if (match) return match.label;
  }
  if (typeof raw === "string" && /fecha|_at$/i.test(col.field) && raw) {
    return dateFormatter(raw) || raw;
  }
  if (typeof raw === "object") return "";
  return String(raw);
};

function KpiCard({ label, value, color, icon, divider }) {
  return (
    <Box
      sx={{
        flex: { xs: "1 1 135px", sm: "1 1 165px", md: "1 1 180px" },
        minWidth: 0,
        display: "flex",
        alignItems: "center",
        gap: { xs: 1, sm: 1.5 },
        p: { xs: 1.25, sm: 1.5 },
        borderRadius: 1.5,
        border: `1px solid ${divider}`,
        borderLeft: `4px solid ${color}`,
      }}
    >
      <Box sx={{ color, display: "flex", flexShrink: 0 }}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
          {value}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            display: "block",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </Typography>
      </Box>
    </Box>
  );
}

/**
 * Tabla estándar de todos los módulos (FOTON - Informes de Visitas Comerciales).
 *
 * Props:
 *  - tableId: identificador único (guarda columnas visibles, densidad, modo y anchos)
 *  - title, subtitle, icon: encabezado del módulo
 *  - rows, columns: igual que DataGrid
 *  - actions: botones del encabezado (ej. "Nueva visita")
 *  - exportName: nombre base del archivo Excel / impresión
 *  - customKpis: arreglo opcional de KPIs personalizados [{ label, value, color, icon }]
 *  - statusField: campo opcional para selector rápido de estatus/categoría
 */
export default function AppDataGrid({
  tableId,
  title,
  subtitle,
  icon = null,
  rows: rowsProp,
  columns = [],
  actions = null,
  exportName,
  customKpis = null,
  statusField = null,
  ...gridProps
}) {
  const rows = useMemo(
    () => (Array.isArray(rowsProp) ? rowsProp : []),
    [rowsProp],
  );
  const { theme, p, tint, surface, surfaceElevated, subtleBorder } =
    useThemeTokens();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const apiRef = useGridApiRef();
  const saved = useMemo(() => loadPrefs(tableId), [tableId]);

  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [columnFilters, setColumnFilters] = useState({});
  const [columnVisibilityModel, setColumnVisibilityModel] = useState(
    saved.columnVisibilityModel || {},
  );
  const [columnWidths, setColumnWidths] = useState(saved.columnWidths || {});
  const [density, setDensity] = useState(saved.density || "standard");
  const [widthMode, setWidthMode] = useState(saved.widthMode || "fit");
  const [gridKey, setGridKey] = useState(0);
  const [colsAnchor, setColsAnchor] = useState(null);
  const [paginationModel, setPaginationModel] = useState({
    page: 0,
    pageSize: 25,
  });
  const autosizedRowsRef = useRef(false);

  // Sincronizar preferencias si cambia tableId
  useEffect(() => {
    const prefs = loadPrefs(tableId);
    setColumnVisibilityModel(prefs.columnVisibilityModel || {});
    setColumnWidths(prefs.columnWidths || {});
    setDensity(prefs.density || "standard");
    setWidthMode(prefs.widthMode || "fit");
    setSearch("");
    setColumnFilters({});
    autosizedRowsRef.current = false;
  }, [tableId]);

  // Ajustar pageSize inicial en móvil para evitar listas demasiado largas
  useEffect(() => {
    setPaginationModel((prev) =>
      prev.page === 0 ? { ...prev, pageSize: isMobile ? 10 : 25 } : prev,
    );
  }, [isMobile]);

  useEffect(() => {
    savePrefs(tableId, {
      columnVisibilityModel,
      columnWidths,
      density,
      widthMode,
    });
  }, [tableId, columnVisibilityModel, columnWidths, density, widthMode]);

  const preparedColumns = useMemo(
    () =>
      columns.map((c) => {
        if (c.type === "actions") {
          return {
            ...c,
            sortable: false,
            filterable: false,
            hideable: false,
            resizable: false,
          };
        }
        const savedWidth = columnWidths[c.field];
        const base = { minWidth: 120, ...c };
        if (typeof savedWidth === "number" && savedWidth > 40) {
          const { flex, ...rest } = base;
          return { ...rest, width: savedWidth };
        }
        return base;
      }),
    [columns, columnWidths],
  );

  // Primera columna de opciones (estatus/estado): filtro rápido + KPIs
  const statusCol = useMemo(() => {
    if (statusField) {
      return preparedColumns.find(
        (c) =>
          c.field === statusField &&
          c.type === "singleSelect" &&
          Array.isArray(c.valueOptions),
      );
    }
    return (
      preparedColumns.find(
        (c) =>
          c.type === "singleSelect" &&
          Array.isArray(c.valueOptions) &&
          /estado|estatus|status/i.test(c.field),
      ) ||
      preparedColumns.find(
        (c) => c.type === "singleSelect" && Array.isArray(c.valueOptions),
      )
    );
  }, [preparedColumns, statusField]);

  const kpis = useMemo(() => {
    if (Array.isArray(customKpis) && customKpis.length > 0) {
      return customKpis;
    }

    const list = [
      {
        label: "Total de registros",
        value: rows.length,
        color: p.primary.main,
        icon: <GridViewIcon />,
      },
    ];
    if (statusCol) {
      const fallback = [p.warning.main, p.info.main, p.secondary.main];
      let i = 0;
      statusCol.valueOptions
        .slice(0, 5)
        .map(optionOf)
        .forEach((o) => {
          const l = String(o.label).toLowerCase();
          const isNeg = /inactiv|baja|cancel|vencid/.test(l);
          const isPos = !isNeg && /activ|complet/.test(l);
          const color = isPos
            ? p.success.main
            : isNeg
              ? p.error.main
              : fallback[i++ % fallback.length];
          list.push({
            label: o.label,
            value: rows.filter(
              (r) => String(getRawValue(r, statusCol, apiRef)) === String(o.value),
            ).length,
            color,
            icon: isPos ? (
              <CheckCircleIcon />
            ) : isNeg ? (
              <CancelIcon />
            ) : (
              <FiberManualRecordIcon />
            ),
          });
        });
    }
    return list;
  }, [customKpis, rows, statusCol, p, apiRef]);

  const dataColumns = useMemo(
    () => preparedColumns.filter((c) => c.type !== "actions"),
    [preparedColumns],
  );

  const filterableColumns = useMemo(
    () =>
      dataColumns.filter(
        (c) =>
          c !== statusCol &&
          c.filterable !== false &&
          columnVisibilityModel[c.field] !== false &&
          (!c.type || ["string", "number", "singleSelect"].includes(c.type)) &&
          (c.type !== "singleSelect" || Array.isArray(c.valueOptions)),
      ),
    [dataColumns, columnVisibilityModel, statusCol],
  );

  // Filtrado en cliente: soporta múltiples filtros simultáneos sin límite de DataGrid Community,
  // ignora acentos y busca también en valores formateados (estatus, roles, fechas).
  const filteredRows = useMemo(() => {
    const activeEntries = Object.entries(columnFilters).filter(
      ([, v]) => v !== "" && v !== undefined && v !== null,
    );
    const tokens = normalizeText(search).split(/\s+/).filter(Boolean);

    if (activeEntries.length === 0 && tokens.length === 0) {
      return rows;
    }

    return rows.filter((row) => {
      for (const [field, filterVal] of activeEntries) {
        const col = dataColumns.find((c) => c.field === field);
        if (!col) continue;
        const raw = getRawValue(row, col, apiRef);
        const display = getDisplayValue(row, col, apiRef);

        if (col.type === "singleSelect") {
          if (
            String(raw) !== String(filterVal) &&
            normalizeText(display) !== normalizeText(filterVal)
          ) {
            return false;
          }
        } else if (col.type === "number") {
          if (String(raw ?? "") !== String(filterVal).trim()) {
            return false;
          }
        } else {
          const needle = normalizeText(filterVal);
          if (
            !normalizeText(display).includes(needle) &&
            !normalizeText(raw).includes(needle)
          ) {
            return false;
          }
        }
      }

      if (tokens.length > 0) {
        const haystack = dataColumns
          .map((col) => {
            const raw = getRawValue(row, col, apiRef);
            const display = getDisplayValue(row, col, apiRef);
            return `${normalizeText(display)} ${typeof raw === "object" ? "" : normalizeText(raw)}`;
          })
          .join(" ");
        for (const tok of tokens) {
          if (!haystack.includes(tok)) return false;
        }
      }

      return true;
    });
  }, [rows, columnFilters, search, dataColumns, apiRef]);

  // Al cambiar los filtros, volver a página 0
  useEffect(() => {
    setPaginationModel((prev) =>
      prev.page === 0 ? prev : { ...prev, page: 0 },
    );
  }, [search, columnFilters]);

  // Si está guardado modo "ajustar al contenido", re-aplicar cuando lleguen las filas asíncronas
  useEffect(() => {
    if (
      widthMode === "content" &&
      rows.length > 0 &&
      !autosizedRowsRef.current &&
      Object.keys(columnWidths).length === 0
    ) {
      autosizedRowsRef.current = true;
      const timer = setTimeout(() => {
        apiRef.current?.autosizeColumns({
          includeHeaders: true,
          includeOutliers: true,
          expand: true,
        });
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [widthMode, rows.length, columnWidths, apiRef]);

  const activeColumnFilters = Object.entries(columnFilters).filter(
    ([f, v]) => f !== statusCol?.field && v !== "" && v != null,
  ).length;
  const hasFilters =
    search !== "" ||
    Object.values(columnFilters).some((v) => v !== "" && v != null);

  const clearAll = () => {
    setSearch("");
    setColumnFilters({});
  };

  const baseName = exportName || title || tableId;
  const fileBase = `${String(baseName).replace(/[^\wÁÉÍÓÚáéíóúñÑ-]+/g, "_")}_${new Date()
    .toISOString()
    .slice(0, 10)}`;

  // Obtiene filas ordenadas según DataGrid (o filteredRows como respaldo) y columnas visibles sin acciones
  const getExportData = () => {
    const api = apiRef.current;
    let exportRows = filteredRows;
    let exportCols = dataColumns.filter(
      (c) => columnVisibilityModel[c.field] !== false,
    );

    if (api) {
      try {
        const ids = gridFilteredSortedRowIdsSelector(apiRef);
        if (Array.isArray(ids)) {
          exportRows = ids.map((id) => api.getRow(id)).filter(Boolean);
        }
        const visCols = gridVisibleColumnDefinitionsSelector(apiRef).filter(
          (c) => c.type !== "actions",
        );
        if (visCols.length > 0) {
          exportCols = visCols;
        }
      } catch {
        /* usar respaldo filteredRows / dataColumns */
      }
    }

    return { exportRows, exportCols };
  };

  const handleExcel = () => {
    const { exportRows, exportCols } = getExportData();
    const headers = exportCols.map((c) => c.headerName || c.field);
    const data = exportRows.map((row) => {
      const out = {};
      exportCols.forEach((c) => {
        const raw = getRawValue(row, c, apiRef);
        out[c.headerName || c.field] =
          c.type === "number" && typeof raw === "number"
            ? raw
            : getDisplayValue(row, c, apiRef);
      });
      return out;
    });
    const ws = XLSX.utils.json_to_sheet(data, { header: headers });
    ws["!cols"] = exportCols.map((c) => {
      const h = String(c.headerName || c.field);
      const maxLen = data.reduce(
        (acc, r) => Math.max(acc, String(r[h] ?? "").length),
        h.length,
      );
      return { wch: Math.min(Math.max(maxLen + 2, 10), 50) };
    });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      ws,
      String(baseName)
        .replace(/[\\/?*[\]:]/g, "")
        .slice(0, 31) || "Datos",
    );
    XLSX.writeFile(wb, `${fileBase}.xlsx`);
  };

  // Impresión corporativa limpia (siempre fondo blanco y texto oscuro, sin alterar columnas ni tema)
  const handlePrint = () => {
    const { exportRows, exportCols } = getExportData();
    const fechaImpresion = new Date().toLocaleString("es-MX");

    const headCells = exportCols
      .map((c) => `<th>${escapeHtml(c.headerName || c.field)}</th>`)
      .join("");
    const bodyRows = exportRows.length
      ? exportRows
          .map(
            (row) =>
              `<tr>${exportCols
                .map(
                  (c) =>
                    `<td>${escapeHtml(getDisplayValue(row, c, apiRef))}</td>`,
                )
                .join("")}</tr>`,
          )
          .join("")
      : `<tr><td colspan="${Math.max(exportCols.length, 1)}" style="text-align:center;padding:16px;color:#666;">Sin registros para mostrar</td></tr>`;

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(fileBase)}</title>
  <style>
    @page { size: landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #111; background: #fff; margin: 0; font-size: 11px; }
    .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #1976d2; padding-bottom: 8px; margin-bottom: 12px; }
    .title { font-size: 16px; font-weight: 700; margin: 0; }
    .subtitle { font-size: 11px; color: #555; margin: 2px 0 0; }
    .meta { text-align: right; font-size: 10px; color: #555; }
    table { width: 100%; border-collapse: collapse; table-layout: auto; }
    thead { display: table-header-group; }
    tr { page-break-inside: avoid; }
    th { background: #eef3f9; color: #111; font-weight: 700; text-align: left; padding: 6px 8px; border: 1px solid #cfd8dc; font-size: 10px; text-transform: uppercase; }
    td { padding: 5px 8px; border: 1px solid #e0e0e0; vertical-align: top; word-break: break-word; }
    tbody tr:nth-child(even) { background: #fafafa; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <p class="title">FOTON — ${escapeHtml(title || baseName)}</p>
      ${subtitle ? `<p class="subtitle">${escapeHtml(subtitle)}</p>` : ""}
    </div>
    <div class="meta">
      <div>Fecha: ${escapeHtml(fechaImpresion)}</div>
      <div>Registros: ${exportRows.length} de ${rows.length}</div>
    </div>
  </div>
  <table>
    <thead><tr>${headCells}</tr></thead>
    <tbody>${bodyRows}</tbody>
  </table>
</body>
</html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const win = iframe.contentWindow;
    const doc = iframe.contentDocument || win?.document;
    if (!doc || !win) {
      iframe.remove();
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    const cleanup = () => {
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 300);
    };

    win.onafterprint = cleanup;
    setTimeout(() => {
      win.focus();
      win.print();
    }, 150);
  };

  const handleWidthMode = (_, mode) => {
    if (!mode) return;
    setWidthMode(mode);
    if (mode === "content") {
      setColumnWidths({});
      autosizedRowsRef.current = true;
      setTimeout(
        () =>
          apiRef.current?.autosizeColumns({
            includeHeaders: true,
            includeOutliers: true,
            expand: true,
          }),
        30,
      );
    } else {
      setColumnWidths({});
      autosizedRowsRef.current = false;
      setGridKey((k) => k + 1);
    }
  };

  const handleColumnWidthChange = (params) => {
    if (!params?.colDef?.field || typeof params.width !== "number") return;
    setColumnWidths((prev) => ({
      ...prev,
      [params.colDef.field]: Math.round(params.width),
    }));
  };

  const toggleableColumns = dataColumns.filter((c) => c.hideable !== false);
  const allVisible = toggleableColumns.every(
    (c) => columnVisibilityModel[c.field] !== false,
  );
  const setAllColumns = (visible) => {
    const model = {};
    toggleableColumns.forEach((c) => {
      model[c.field] = visible;
    });
    setColumnVisibilityModel(model);
  };
  const resetPrefs = () => {
    setColumnVisibilityModel({});
    setColumnWidths({});
    setDensity("standard");
    setWidthMode("fit");
    autosizedRowsRef.current = false;
    setGridKey((k) => k + 1);
    clearAll();
    setColsAnchor(null);
  };

  const setFilter = (field, value) =>
    setColumnFilters((f) => ({ ...f, [field]: value }));

  const selectValue = (field) => {
    const v = columnFilters[field];
    return v === undefined || v === null || v === "" ? "all" : v;
  };

  return (
    <Paper
      elevation={0}
      sx={{
        flexShrink: 0,
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        borderRadius: 2,
        border: `1px solid ${subtleBorder}`,
        backgroundColor: surface,
        boxShadow: "0 1px 3px rgba(0, 0, 0, 0.12)",
        overflow: "hidden",
      }}
    >
      {/* ===== Encabezado del módulo ===== */}
      <Box
        sx={{
          px: { xs: 2, sm: 3 },
          py: { xs: 1.5, sm: 2 },
          display: "flex",
          flexWrap: "wrap",
          gap: { xs: 1.5, sm: 2 },
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: `1px solid ${subtleBorder}`,
          backgroundColor: surfaceElevated,
        }}
      >
        <Box
          sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}
        >
          <Box
            sx={{
              width: 40,
              height: 40,
              flexShrink: 0,
              borderRadius: 1.5,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: p.primary.main,
              backgroundColor: tint(0.12),
            }}
          >
            {icon || <GridViewIcon />}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
        </Box>
        {actions && (
          <Box
            sx={{
              display: "flex",
              gap: 1,
              flexWrap: "wrap",
              "& .MuiButton-root": {
                borderRadius: 1.5,
                textTransform: "none",
                fontWeight: 600,
              },
            }}
          >
            {actions}
          </Box>
        )}
      </Box>

      {/* ===== KPIs ===== */}
      <Box
        sx={{
          px: { xs: 2, sm: 3 },
          pt: { xs: 1.5, sm: 2 },
          display: "flex",
          flexWrap: "wrap",
          gap: { xs: 1, sm: 2 },
        }}
      >
        {kpis.map((k) => (
          <KpiCard key={k.label} {...k} divider={subtleBorder} />
        ))}
      </Box>

      {/* ===== Filtros y herramientas (fuera de la tabla) ===== */}
      <Box
        sx={{
          px: { xs: 2, sm: 3 },
          py: { xs: 1.5, sm: 2 },
          display: "flex",
          flexWrap: "wrap",
          gap: { xs: 1.25, sm: 2 },
          alignItems: "center",
        }}
      >
        <TextField
          size="small"
          placeholder="Buscar en toda la tabla"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{
            flex: "1 1 200px",
            maxWidth: { xs: "100%", md: 420 },
            minWidth: 0,
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: search ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    aria-label="Limpiar búsqueda"
                    onClick={() => setSearch("")}
                  >
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : null,
            },
          }}
        />

        {statusCol && (
          <TextField
            select
            size="small"
            label={statusCol.headerName || statusCol.field}
            value={selectValue(statusCol.field)}
            onChange={(e) =>
              setFilter(
                statusCol.field,
                e.target.value === "all" ? "" : e.target.value,
              )
            }
            sx={{
              flex: { xs: "1 1 130px", md: "0 0 auto" },
              minWidth: { xs: 120, md: 170 },
            }}
          >
            <MenuItem value="all">Todos</MenuItem>
            {statusCol.valueOptions.map(optionOf).map((o) => (
              <MenuItem key={String(o.value)} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>
        )}

        {filterableColumns.length > 0 && (
          <Button
            size="small"
            variant={
              showFilters || activeColumnFilters ? "contained" : "outlined"
            }
            disableElevation
            startIcon={<FilterListIcon />}
            onClick={() => setShowFilters((s) => !s)}
            sx={{ textTransform: "none" }}
          >
            Más filtros{activeColumnFilters ? ` (${activeColumnFilters})` : ""}
          </Button>
        )}

        {hasFilters && (
          <Button
            size="small"
            startIcon={<FilterAltOffIcon />}
            onClick={clearAll}
            sx={{ textTransform: "none" }}
          >
            Limpiar filtros
          </Button>
        )}

        <Box
          sx={{
            ml: { xs: 0, md: "auto" },
            width: { xs: "100%", md: "auto" },
            display: "flex",
            alignItems: "center",
            justifyContent: { xs: "space-between", md: "flex-end" },
            gap: 1,
            flexWrap: "wrap",
          }}
        >
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ fontWeight: 600, mr: { xs: 0, md: 1 } }}
          >
            {filteredRows.length} de {rows.length} registros
          </Typography>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              flexWrap: "wrap",
            }}
          >
            <ToggleButtonGroup
              size="small"
              exclusive
              value={density}
              onChange={(_, v) => v && setDensity(v)}
              aria-label="Densidad de filas"
            >
              <ToggleButton value="compact" aria-label="Compacta">
                <Tooltip title="Compacta">
                  <ViewHeadlineIcon fontSize="small" />
                </Tooltip>
              </ToggleButton>
              <ToggleButton value="standard" aria-label="Estándar">
                <Tooltip title="Estándar">
                  <TableRowsIcon fontSize="small" />
                </Tooltip>
              </ToggleButton>
              <ToggleButton value="comfortable" aria-label="Cómoda">
                <Tooltip title="Cómoda">
                  <ViewStreamIcon fontSize="small" />
                </Tooltip>
              </ToggleButton>
            </ToggleButtonGroup>

            <ToggleButtonGroup
              size="small"
              exclusive
              value={widthMode}
              onChange={handleWidthMode}
              aria-label="Ancho de columnas"
            >
              <ToggleButton value="fit" aria-label="Ajustar a pantalla">
                <Tooltip title="Ajustar columnas a la pantalla">
                  <FitScreenIcon fontSize="small" />
                </Tooltip>
              </ToggleButton>
              <ToggleButton value="content" aria-label="Ajustar al contenido">
                <Tooltip title="Ajustar ancho al contenido">
                  <SwapHorizIcon fontSize="small" />
                </Tooltip>
              </ToggleButton>
            </ToggleButtonGroup>

            <Tooltip title="Administrar columnas">
              <IconButton
                size="small"
                aria-label="Administrar columnas"
                onClick={(e) => setColsAnchor(e.currentTarget)}
                sx={{ border: `1px solid ${p.divider}`, borderRadius: 1 }}
              >
                <ViewColumnIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Descargar Excel (.xlsx)">
              <IconButton
                size="small"
                aria-label="Descargar Excel"
                onClick={handleExcel}
                sx={{ border: `1px solid ${p.divider}`, borderRadius: 1 }}
              >
                <FileDownloadIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Imprimir">
              <IconButton
                size="small"
                aria-label="Imprimir"
                onClick={handlePrint}
                sx={{ border: `1px solid ${p.divider}`, borderRadius: 1 }}
              >
                <PrintIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </Box>

      {/* ===== Panel de filtros por columna ===== */}
      <Collapse in={showFilters} unmountOnExit>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              md: "repeat(3, 1fr)",
              lg: "repeat(4, 1fr)",
            },
            gap: 1.5,
            px: { xs: 2, sm: 3 },
            py: 2,
            borderTop: `1px solid ${p.divider}`,
            backgroundColor: p.action.hover,
          }}
        >
          {filterableColumns.map((col) =>
            col.type === "singleSelect" ? (
              <TextField
                select
                key={col.field}
                size="small"
                fullWidth
                label={col.headerName || col.field}
                value={selectValue(col.field)}
                onChange={(e) =>
                  setFilter(
                    col.field,
                    e.target.value === "all" ? "" : e.target.value,
                  )
                }
              >
                <MenuItem value="all">Todos</MenuItem>
                {col.valueOptions.map(optionOf).map((o) => (
                  <MenuItem key={String(o.value)} value={o.value}>
                    {o.label}
                  </MenuItem>
                ))}
              </TextField>
            ) : (
              <TextField
                key={col.field}
                size="small"
                fullWidth
                type={col.type === "number" ? "number" : "text"}
                label={col.headerName || col.field}
                value={columnFilters[col.field] ?? ""}
                onChange={(e) => setFilter(col.field, e.target.value)}
              />
            ),
          )}
        </Box>
      </Collapse>

      {/* ===== Menú de columnas ===== */}
      <Menu
        anchorEl={colsAnchor}
        open={Boolean(colsAnchor)}
        onClose={() => setColsAnchor(null)}
        slotProps={{ paper: { sx: { maxHeight: 420, minWidth: 240 } } }}
      >
        <MenuItem onClick={() => setAllColumns(!allVisible)}>
          <ListItemIcon>
            <Checkbox
              edge="start"
              size="small"
              checked={allVisible}
              indeterminate={
                !allVisible &&
                toggleableColumns.some(
                  (c) => columnVisibilityModel[c.field] !== false,
                )
              }
              disableRipple
            />
          </ListItemIcon>
          <ListItemText primary="Mostrar / ocultar todas" />
        </MenuItem>
        <Divider />
        {toggleableColumns.map((c) => (
          <MenuItem
            key={c.field}
            onClick={() =>
              setColumnVisibilityModel((m) => ({
                ...m,
                [c.field]: m[c.field] === false,
              }))
            }
          >
            <ListItemIcon>
              <Checkbox
                edge="start"
                size="small"
                checked={columnVisibilityModel[c.field] !== false}
                disableRipple
              />
            </ListItemIcon>
            <ListItemText primary={c.headerName || c.field} />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={resetPrefs}>
          <ListItemIcon>
            <RestartAltIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Restablecer vista" />
        </MenuItem>
      </Menu>

      {/* ===== Tabla ===== */}
      <Box
        sx={
          isMobile
            ? {
                width: "100%",
                display: "flex",
                flexDirection: "column",
                minWidth: 0,
                minHeight: 320,
              }
            : {
                width: "100%",
                height: 560,
                minWidth: 0,
              }
        }
      >
        <DataGrid
          key={gridKey}
          apiRef={apiRef}
          rows={filteredRows}
          columns={preparedColumns}
          density={density}
          checkboxSelection={false}
          disableRowSelectionOnClick
          disableColumnFilter
          columnVisibilityModel={columnVisibilityModel}
          onColumnVisibilityModelChange={setColumnVisibilityModel}
          onColumnWidthChange={handleColumnWidthChange}
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[10, 25, 50, 100]}
          initialState={{
            sorting: { sortModel: [{ field: "id", sort: "desc" }] },
          }}
          localeText={esES.components.MuiDataGrid.defaultProps.localeText}
          sx={{
            border: "none",
            backgroundColor: "transparent",
            borderTop: `1px solid ${subtleBorder}`,
            borderRadius: 0,
            "& .MuiDataGrid-columnHeaders": {
              backgroundColor: tint(0.08),
              borderBottom: `1px solid ${subtleBorder}`,
            },
            "& .MuiDataGrid-columnHeader": {
              backgroundColor: "transparent",
            },
            "& .MuiDataGrid-columnHeaderTitle": {
              fontWeight: 700,
              fontSize: "0.8rem",
              textTransform: "uppercase",
              letterSpacing: 0.5,
              color: p.text.primary,
            },
            "& .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus-within, & .MuiDataGrid-cell:focus-within":
              { outline: "none" },
            "& .MuiDataGrid-footerContainer": {
              borderTop: `1px solid ${p.divider}`,
              minHeight: 52,
            },
            "& .MuiTablePagination-toolbar": {
              flexWrap: "wrap",
              justifyContent: { xs: "center", sm: "flex-end" },
              px: { xs: 1, sm: 2 },
              py: { xs: 0.5, sm: 0 },
              rowGap: 0.5,
            },
            "& .MuiTablePagination-spacer": {
              display: { xs: "none", sm: "block" },
            },
            "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows":
              {
                fontSize: { xs: "0.78rem", sm: "0.875rem" },
                my: 0.5,
              },
            "& .MuiDataGrid-cell": {
              borderBottom: `1px solid ${p.divider}`,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            },
            "& .MuiDataGrid-columnSeparator": {
              opacity: 0.35,
              cursor: "col-resize",
            },
            "& .MuiDataGrid-columnSeparator:hover": {
              opacity: 1,
              color: p.primary.main,
            },
            "& .MuiDataGrid-row:hover": {
              backgroundColor: p.action.hover,
              transition: "0.2s ease-in-out",
            },
          }}
          {...gridProps}
        />
      </Box>
    </Paper>
  );
}
