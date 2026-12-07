import React, { useContext, useMemo } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Typography,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import AddIcon from "@mui/icons-material/Add";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import TourIcon from "@mui/icons-material/Tour";
import GroupsIcon from "@mui/icons-material/Groups";
import BusinessIcon from "@mui/icons-material/Business";
import StorefrontIcon from "@mui/icons-material/Storefront";
import { GridActionsCellItem } from "@mui/x-data-grid";
import { useNavigate } from "react-router-dom";
import AppDataGrid from "./AppDataGrid";
import VisitasContext from "../../Context/Visitas/VisitasContext";
import { dateFormatter } from "../../Utils/dateFormatter";
import useThemeTokens from "../../Utils/useThemeTokens";
import {
  TIPO_VISITA_OPTIONS,
  VISIT_TYPE_OPTIONS,
  getAvailableMonths,
  getClientesVisitados,
  getDestinatarioVisita,
  getDiasVisita,
  getFechaVisitaTexto,
  getVisitMonthKey,
} from "../../Utils/visitasMetrics";

export default function TableVisitas({ rows = [] }) {
  const { p, isDark, tint } = useThemeTokens();
  const navigate = useNavigate();
  const role_id = localStorage.getItem("role_id");
  const { descargarPDF, loadingPdfIds } = useContext(VisitasContext);

  const directoColor = isDark ? "#60A5FA" : "#2563EB";
  const distribuidorColor = isDark ? "#A78BFA" : "#7C3AED";

  const monthOptions = useMemo(() => getAvailableMonths(rows), [rows]);

  const customKpis = useMemo(() => {
    const list = Array.isArray(rows) ? rows : [];
    const totalClientes = list.reduce(
      (acc, r) => acc + getClientesVisitados(r),
      0,
    );
    const totalDirecto = list.filter(
      (r) => r.visit_type === "cliente_directo",
    ).length;
    const totalDistribuidor = list.filter(
      (r) => r.visit_type === "distribuidor",
    ).length;

    return [
      {
        label: "Total de visitas",
        value: list.length,
        color: p.primary.main,
        icon: <TourIcon />,
      },
      {
        label: "Total clientes visitados",
        value: totalClientes,
        color: isDark ? "#38BDF8" : "#0284C7",
        icon: <GroupsIcon />,
      },
      {
        label: "Cliente directo",
        value: totalDirecto,
        color: directoColor,
        icon: <BusinessIcon />,
      },
      {
        label: "Distribuidor",
        value: totalDistribuidor,
        color: distribuidorColor,
        icon: <StorefrontIcon />,
      },
    ];
  }, [rows, p, isDark, directoColor, distribuidorColor]);

  const columns = [
    {
      field: "actions",
      headerName: "Acciones",
      flex: 0.7,
      align: "center",
      headerAlign: "center",
      minWidth: 120,
      type: "actions",
      getActions: (params) => {
        const descargando = loadingPdfIds?.includes(params.id);
        const actions = [
          <GridActionsCellItem
            key="view"
            icon={<VisibilityIcon sx={{ color: "#38BDF8" }} />}
            label="Ver detalles"
            onClick={() => navigate(`/DetalleVisita/${params.id}`)}
          />,
        ];
        if (role_id !== "4") {
          actions.push(
            <GridActionsCellItem
              key="edit"
              icon={<EditIcon sx={{ color: "#FB923C" }} />}
              label="Editar"
              onClick={() => navigate(`/EditarVisita/${params.id}`)}
            />,
          );
        }
        actions.push(
          <GridActionsCellItem
            key="pdf"
            icon={
              descargando ? (
                <CircularProgress size={20} thickness={5} />
              ) : (
                <PictureAsPdfIcon sx={{ color: "#EF4444" }} />
              )
            }
            label={descargando ? "Descargando..." : "Descargar PDF"}
            disabled={descargando}
            onClick={() => descargarPDF(params.id)}
          />,
        );

        return actions;
      },
    },
    {
      field: "id",
      headerName: "Id",
      flex: 0.5,
      align: "center",
      headerAlign: "center",
      minWidth: 80,
    },
    {
      field: "destinatario",
      headerName: "Cliente / Distribuidor",
      flex: 1.3,
      align: "left",
      headerAlign: "left",
      minWidth: 210,
      valueGetter: (_, row) => getDestinatarioVisita(row),
      renderCell: (params) => {
        const row = params.row;
        const primary = getDestinatarioVisita(row);
        const sub =
          row.visit_type === "distribuidor"
            ? [row.distributor_visit?.grupo, row.distributor_visit?.plaza]
                .filter(Boolean)
                .join(" · ")
            : "Cliente directo";

        return (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              height: "100%",
              lineHeight: 1.2,
              overflow: "hidden",
            }}
          >
            <Typography variant="body2" fontWeight={600} color="text.primary" noWrap>
              {primary}
            </Typography>
            {sub && (
              <Typography variant="caption" color="text.secondary" noWrap>
                {sub}
              </Typography>
            )}
          </Box>
        );
      },
    },
    {
      field: "clientes_visitados",
      headerName: "Total de clientes visitados",
      type: "number",
      flex: 0.9,
      align: "center",
      headerAlign: "center",
      minWidth: 195,
      valueGetter: (_, row) => getClientesVisitados(row),
      renderCell: (params) => {
        const val = Number(params.value ?? 0);
        return (
          <Box
            sx={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minWidth: 36,
              px: 1.25,
              py: 0.3,
              borderRadius: 1.5,
              fontWeight: 700,
              fontSize: "0.85rem",
              backgroundColor: val > 0 ? tint(0.16) : p.action.hover,
              color: val > 0 ? p.primary.main : p.text.secondary,
            }}
          >
            {val}
          </Box>
        );
      },
    },
    {
      field: "dias_en_campo",
      headerName: "Días en campo",
      type: "number",
      flex: 0.7,
      align: "center",
      headerAlign: "center",
      minWidth: 130,
      valueGetter: (_, row) => getDiasVisita(row),
    },
    {
      field: "user",
      headerName: "Regional",
      flex: 1.2,
      align: "left",
      headerAlign: "left",
      minWidth: 200,
      valueGetter: (_, row) => {
        const name = row.user?.name;
        const email = row.user?.email;
        if (!name && !email) return "Sin regional";
        return `${name ?? "Sin nombre"} - ${email ?? "Sin email"}`;
      },
      renderCell: (params) => {
        const name = params.row.user?.name || "Sin regional";
        const email = params.row.user?.email || "";
        return (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              height: "100%",
              lineHeight: 1.2,
              overflow: "hidden",
            }}
          >
            <Typography variant="body2" fontWeight={600} color="text.primary" noWrap>
              {name}
            </Typography>
            {email && (
              <Typography variant="caption" color="text.secondary" noWrap>
                {email}
              </Typography>
            )}
          </Box>
        );
      },
    },
    {
      field: "visit_type",
      headerName: "Categoría",
      flex: 0.85,
      align: "center",
      headerAlign: "center",
      minWidth: 145,
      type: "singleSelect",
      valueOptions: VISIT_TYPE_OPTIONS,
      renderCell: (params) => {
        const esDirecto = params.value === "cliente_directo";
        const color = esDirecto ? directoColor : distribuidorColor;
        return (
          <Chip
            size="small"
            label={esDirecto ? "Cliente directo" : "Distribuidor"}
            sx={{
              fontWeight: 700,
              bgcolor: `${color}1F`,
              color,
              border: `1px solid ${color}45`,
            }}
          />
        );
      },
    },
    {
      field: "tipo_visita",
      headerName: "Tipo de visita",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 170,
      type: "singleSelect",
      valueOptions: TIPO_VISITA_OPTIONS,
    },
    {
      field: "mes_visita",
      headerName: "Mes",
      flex: 0.8,
      align: "center",
      headerAlign: "center",
      minWidth: 145,
      type: "singleSelect",
      valueOptions: monthOptions,
      valueGetter: (_, row) => getVisitMonthKey(row),
    },
    {
      field: "objetivo",
      headerName: "Objetivo de la visita",
      flex: 1,
      align: "left",
      headerAlign: "left",
      minWidth: 180,
    },
    {
      field: "logros_estrategia",
      headerName: "Logros/Estrategia",
      flex: 1,
      align: "left",
      headerAlign: "left",
      minWidth: 180,
    },
    {
      field: "segment_id",
      headerName: "Segmento",
      flex: 0.7,
      align: "center",
      headerAlign: "center",
      minWidth: 120,
      valueGetter: (_, row) => row.segment?.name ?? "Sin segmento",
    },
    {
      field: "fecha_visita",
      headerName: "Fecha de la visita",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 210,
      valueGetter: (_, row) => getFechaVisitaTexto(row),
    },
    {
      field: "created_at",
      headerName: "Creado en",
      flex: 0.8,
      align: "center",
      headerAlign: "center",
      minWidth: 130,
      renderCell: (params) => dateFormatter(params.value),
    },
  ];

  return (
    <AppDataGrid
      tableId="visitas"
      title="Lista de visitas"
      subtitle="Historial y seguimiento de visitas comerciales"
      icon={<TourIcon />}
      rows={rows}
      columns={columns}
      customKpis={customKpis}
      statusField="visit_type"
      exportName="Visitas_Comerciales"
      actions={
        role_id !== "4" ? (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate("/NuevaVisita")}
          >
            Nueva visita
          </Button>
        ) : null
      }
    />
  );
}
