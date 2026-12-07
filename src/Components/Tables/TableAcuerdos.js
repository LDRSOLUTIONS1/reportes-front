import React, { useContext, useState } from "react";
import { Box, Chip, Tooltip, Typography } from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EventRepeatIcon from "@mui/icons-material/EventRepeat";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import { GridActionsCellItem } from "@mui/x-data-grid";
import AppDataGrid from "./AppDataGrid";
import ModalDetalleAcuerdos from "../Modals/ModalDetalleAcuerdos";
import AcuerdosContext from "../../Context/Acuerdos/AcuerdosContext";
import { dateFormatter } from "../../Utils/dateFormatter";
import { StatusChip } from "../../Utils/StatusChip";

export default function TableAcuerdos({ rows = [] }) {
  const { acuerdo, GetAcuerdo } = useContext(AcuerdosContext);
  const [openModal, setOpenModal] = useState(false);

  const handleClickOpen = async (id) => {
    await GetAcuerdo(id);
    setOpenModal(true);
  };

  const handleClose = () => {
    setOpenModal(false);
  };

  const columns = [
    {
      field: "actions",
      headerName: "Detalle",
      flex: 0.5,
      align: "center",
      headerAlign: "center",
      minWidth: 80,
      type: "actions",
      getActions: (params) => [
        <GridActionsCellItem
          key="view"
          icon={<VisibilityIcon sx={{ color: "#42A5F5" }} />}
          label="Ver detalles"
          onClick={() => handleClickOpen(params.id)}
        />,
      ],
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
      field: "cliente_distribuidor",
      headerName: "Cliente / Distribuidor",
      flex: 1.3,
      align: "center",
      headerAlign: "center",
      minWidth: 220,
      valueGetter: (_, row) => {
        const vr = row.visit_report;
        if (!vr) return "";
        if (vr.visit_type === "cliente_directo") {
          return `Cliente Directo - ${vr.client_visit?.razon_social ?? ""}`;
        }
        if (vr.visit_type === "distribuidor") {
          return `${vr.distributor_visit?.distribuidor ?? ""} - ${vr.distributor_visit?.grupo ?? ""} - ${vr.distributor_visit?.plaza ?? ""}`;
        }
        return "";
      },
      renderCell: (params) => {
        const vr = params.row.visit_report;
        if (!vr) return "-";

        if (vr.visit_type === "cliente_directo") {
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
              <Typography variant="body2" fontWeight={600} noWrap>
                Cliente Directo
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {vr.client_visit?.razon_social}
              </Typography>
            </Box>
          );
        }

        if (vr.visit_type === "distribuidor") {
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
              <Typography variant="body2" fontWeight={600} noWrap>
                {vr.distributor_visit?.distribuidor}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {vr.distributor_visit?.grupo} · {vr.distributor_visit?.plaza}
              </Typography>
            </Box>
          );
        }

        return "-";
      },
    },
    {
      field: "regional",
      headerName: "Regional",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 150,
      valueGetter: (_, row) => row.visit_report?.user?.name ?? "",
    },
    {
      field: "acuerdo",
      headerName: "Acuerdo",
      flex: 1.2,
      align: "center",
      headerAlign: "center",
      minWidth: 160,
    },
    {
      field: "responsable",
      headerName: "Responsable",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 140,
    },
    {
      field: "seguimiento",
      headerName: "Seguimiento",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 150,
    },
    {
      field: "status",
      headerName: "Status",
      flex: 0.8,
      align: "center",
      headerAlign: "center",
      minWidth: 130,
      type: "singleSelect",
      valueOptions: [
        { value: 0, label: "Vencido" },
        { value: 1, label: "Pendiente" },
        { value: 2, label: "Completado" },
        { value: 3, label: "Cancelado" },
      ],
      renderCell: (params) => (
        <Tooltip
          title={params.row.motivo_cancelacion || ""}
          arrow
          disableHoverListener={!params.row.motivo_cancelacion}
        >
          <span>
            <StatusChip estado={params.value} />
          </span>
        </Tooltip>
      ),
    },
    {
      field: "fecha_vigente",
      headerName: "Fecha vigente",
      flex: 0.9,
      align: "center",
      headerAlign: "center",
      minWidth: 135,
      valueGetter: (_, row) => {
        const dates = row.dates ?? [];
        const vigente =
          dates.find((d) => d.estado === 2) ?? dates[dates.length - 1];
        return vigente?.fecha_compromiso ?? row.fecha_compromiso;
      },
      renderCell: (params) => dateFormatter(params.value),
    },
    {
      field: "reprogramaciones",
      headerName: "Reprogramado",
      type: "number",
      flex: 0.7,
      align: "center",
      headerAlign: "center",
      minWidth: 130,
      valueGetter: (_, row) =>
        row.dates?.length > 1 ? row.dates.length - 1 : 0,
      renderCell: (params) => {
        const dates = params.row.dates ?? [];
        const count = params.value;

        if (!count) return "-";

        const original =
          dates.find((d) => d.numero_reprogramacion === 0)?.fecha_compromiso ??
          params.row.fecha_compromiso;

        return (
          <Tooltip title={`Original: ${dateFormatter(original)}`} arrow>
            <Chip
              icon={<EventRepeatIcon sx={{ fontSize: 14 }} />}
              label={count}
              size="small"
              color="warning"
              sx={{ height: 22, fontSize: 11, cursor: "help" }}
            />
          </Tooltip>
        );
      },
    },
  ];

  return (
    <>
      <AppDataGrid
        tableId="acuerdos"
        title="Todos los acuerdos y actividades"
        subtitle="Seguimiento de compromisos registrados en visitas comerciales"
        icon={<TaskAltIcon />}
        rows={rows}
        columns={columns}
        exportName="Acuerdos_Actividades"
      />
      <ModalDetalleAcuerdos
        open={openModal}
        handleClose={handleClose}
        acuerdo={acuerdo}
      />
    </>
  );
}
