import React, { useContext, useState } from "react";
import { Button } from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import AddIcon from "@mui/icons-material/Add";
import SecurityIcon from "@mui/icons-material/Security";
import { GridActionsCellItem } from "@mui/x-data-grid";
import AppDataGrid from "./AppDataGrid";
import ModalDetalleRoles from "../Modals/ModalDetalleRoles";
import RolesContext from "../../Context/Roles/RolesContext";
import { dateFormatter } from "../../Utils/dateFormatter";
import EditRoles from "../../Moduls/Roles/EditRoles";
import AddRoles from "../../Moduls/Roles/AddRoles";
import { EstadoChip } from "../../Utils/EstadoChip";

export default function TableRoles({ rows = [] }) {
  const { role, GetRole } = useContext(RolesContext);

  const [openModal, setOpenModal] = useState(false);
  const handleClickOpen = async (id) => {
    await GetRole(id);
    setOpenModal(true);
  };
  const handleClose = () => {
    setOpenModal(false);
  };

  const [modalUpdate, OpenModalUpdate] = useState(false);
  const [id_role, saveIdRole] = useState(null);
  const handleClickOpenEdit = (id) => {
    OpenModalUpdate(true);
    saveIdRole(id);
  };
  const handleClickCloseEdit = () => {
    OpenModalUpdate(false);
    saveIdRole(null);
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
      headerName: "Rol",
      flex: 1.2,
      align: "center",
      headerAlign: "center",
      minWidth: 160,
    },
    {
      field: "created_at",
      headerName: "Creado en",
      flex: 0.9,
      align: "center",
      headerAlign: "center",
      minWidth: 140,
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
        tableId="roles"
        title="Lista de roles"
        subtitle="Perfiles y niveles de acceso del sistema"
        icon={<SecurityIcon />}
        rows={rows}
        columns={columns}
        exportName="Roles"
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleClickOpenAdd}
          >
            Nuevo rol
          </Button>
        }
      />
      <ModalDetalleRoles
        open={openModal}
        handleClose={handleClose}
        role={role}
      />

      {id_role !== null && (
        <EditRoles
          open={modalUpdate}
          handleClose={handleClickCloseEdit}
          id={id_role}
        />
      )}

      <AddRoles open={modalAdd} handleClose={handleClickCloseAdd} />
    </>
  );
}
