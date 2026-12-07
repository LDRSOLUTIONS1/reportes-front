import React, { useContext, useState } from "react";
import { Button } from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import AddIcon from "@mui/icons-material/Add";
import DescriptionIcon from "@mui/icons-material/Description";
import { GridActionsCellItem } from "@mui/x-data-grid";
import AppDataGrid from "./AppDataGrid";
import ModalDetalleModulos from "../Modals/ModalDetalleModulos";
import ModulosContext from "../../Context/Modulos/ModulosContext";
import { dateFormatter } from "../../Utils/dateFormatter";
import EditModulos from "../../Moduls/Modulos/EditModulos";
import AddModulos from "../../Moduls/Modulos/AddModulos";
import { EstadoChip } from "../../Utils/EstadoChip";

export default function TableModulos({ rows = [] }) {
  const { modulo, GetModulo } = useContext(ModulosContext);

  const [openModal, setOpenModal] = useState(false);
  const handleClickOpen = async (id) => {
    await GetModulo(id);
    setOpenModal(true);
  };
  const handleClose = () => {
    setOpenModal(false);
  };

  const [modalUpdate, OpenModalUpdate] = useState(false);
  const [id_modulo, saveIdModulo] = useState(null);
  const handleClickOpenEdit = (id) => {
    OpenModalUpdate(true);
    saveIdModulo(id);
  };
  const handleClickCloseEdit = () => {
    OpenModalUpdate(false);
    saveIdModulo(null);
  };

  const [modalAdd, setOpenModalAdd] = useState(false);
  const handleClickOpenAdd = () => {
    setOpenModalAdd(true);
  };
  const handleClickCloseAdd = () => {
    setOpenModalAdd(false);
  };

  const columns = [
    {
      field: "actions",
      headerName: "Acciones",
      flex: 0.5,
      align: "center",
      headerAlign: "center",
      minWidth: 100,
      type: "actions",
      getActions: (params) => [
        <GridActionsCellItem
          key="view"
          icon={<VisibilityIcon sx={{ color: "#42A5F5" }} />}
          label="Ver detalles"
          onClick={() => handleClickOpen(params.id)}
        />,
        <GridActionsCellItem
          key="edit"
          icon={<EditIcon sx={{ color: "#ed6c02" }} />}
          label="Editar"
          onClick={() => handleClickOpenEdit(params.id)}
        />,
      ],
    },
    {
      field: "id",
      headerName: "Id",
      flex: 0.5,
      align: "center",
      headerAlign: "center",
      minWidth: 90,
    },
    {
      field: "name",
      headerName: "Módulo",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 140,
    },
    {
      field: "title",
      headerName: "Título",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 140,
    },
    {
      field: "segment",
      headerName: "Segmento",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 140,
    },
    {
      field: "icon",
      headerName: "Icono",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 130,
    },
    {
      field: "created_at",
      headerName: "Creado en",
      flex: 0.9,
      align: "center",
      headerAlign: "center",
      minWidth: 130,
      renderCell: (params) => dateFormatter(params.value),
    },
    {
      field: "estado",
      headerName: "Estatus",
      flex: 0.6,
      align: "center",
      headerAlign: "center",
      minWidth: 120,
      type: "singleSelect",
      valueOptions: [
        { value: 1, label: "Inactivo" },
        { value: 2, label: "Activo" },
      ],
      renderCell: (params) => <EstadoChip estado={params.value} />,
    },
  ];

  return (
    <>
      <AppDataGrid
        tableId="modulos"
        title="Lista de módulos"
        subtitle="Configuración de módulos del sistema"
        icon={<DescriptionIcon />}
        rows={rows}
        columns={columns}
        exportName="Modulos"
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleClickOpenAdd}
          >
            Nuevo módulo
          </Button>
        }
      />
      <ModalDetalleModulos
        open={openModal}
        handleClose={handleClose}
        modulo={modulo}
      />

      {id_modulo !== null && (
        <EditModulos
          open={modalUpdate}
          handleClose={handleClickCloseEdit}
          id={id_modulo}
        />
      )}

      <AddModulos open={modalAdd} handleClose={handleClickCloseAdd} />
    </>
  );
}
