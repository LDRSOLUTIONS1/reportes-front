import React from "react";
import { Chip } from "@mui/material";
import HistoryIcon from "@mui/icons-material/History";
import AppDataGrid from "./AppDataGrid";
import { dateFormatter } from "../../Utils/dateFormatter";

export default function TableLogs({ rows = [] }) {
  const columns = [
    {
      field: "id",
      headerName: "Id",
      flex: 0.5,
      align: "center",
      headerAlign: "center",
      minWidth: 85,
    },
    {
      field: "nombre_usuario",
      headerName: "Usuario",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 160,
      valueGetter: (_, row) => row.user?.name ?? "N/A",
    },
    {
      field: "login_at",
      headerName: "Entró",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 165,
      renderCell: (params) => dateFormatter(params.value),
    },
    {
      field: "logout_at",
      headerName: "Salió",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 165,
      valueGetter: (_, row) =>
        row.logout_at ? dateFormatter(row.logout_at) : "Sesión activa",
      renderCell: (params) =>
        params.row.logout_at ? (
          dateFormatter(params.row.logout_at)
        ) : (
          <Chip
            label="Sesión activa"
            color="success"
            size="small"
            variant="outlined"
          />
        ),
    },
    {
      field: "estado_sesion",
      headerName: "Estatus",
      flex: 0.7,
      align: "center",
      headerAlign: "center",
      minWidth: 130,
      type: "singleSelect",
      valueOptions: [
        { value: "activa", label: "Activa" },
        { value: "cerrada", label: "Cerrada" },
      ],
      valueGetter: (_, row) => (row.logout_at ? "cerrada" : "activa"),
      renderCell: (params) => (
        <Chip
          label={params.value === "activa" ? "Activa" : "Cerrada"}
          color={params.value === "activa" ? "success" : "default"}
          size="small"
          variant="outlined"
        />
      ),
    },
    {
      field: "ip_address",
      headerName: "IP",
      flex: 0.8,
      align: "center",
      headerAlign: "center",
      minWidth: 130,
    },
    {
      field: "user_agent",
      headerName: "Navegador",
      flex: 1.4,
      align: "center",
      headerAlign: "center",
      minWidth: 220,
    },
  ];

  return (
    <AppDataGrid
      tableId="logs"
      title="Lista de logs"
      subtitle="Bitácora de inicios y cierres de sesión"
      icon={<HistoryIcon />}
      rows={rows}
      columns={columns}
      statusField="estado_sesion"
      exportName="Logs_Acceso"
    />
  );
}
