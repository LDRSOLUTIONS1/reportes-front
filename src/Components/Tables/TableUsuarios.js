import React, { useContext, useEffect, useState } from "react";
import { Button } from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import AddIcon from "@mui/icons-material/Add";
import GroupIcon from "@mui/icons-material/Group";
import { GridActionsCellItem } from "@mui/x-data-grid";
import AppDataGrid from "./AppDataGrid";
import ModalDetalleUsuarios from "../Modals/ModalDetalleUsuarios";
import UsuariosContext from "../../Context/Usuarios/UsuariosContext";
import { dateFormatter } from "../../Utils/dateFormatter";
import EditUsuarios from "../../Moduls/Usuarios/EditUsuarios";
import AddUsuarios from "../../Moduls/Usuarios/AddUsuarios";
import { EstadoChip } from "../../Utils/EstadoChip";
import RolesContext from "../../Context/Roles/RolesContext";
import SegmentosContext from "../../Context/Segmentos/SegmentosContext";

export default function TableUsuarios({ rows = [] }) {
  const { usuario, GetUsuario } = useContext(UsuariosContext);
  const { roles, GetRoles } = useContext(RolesContext);
  const { segmentos, GetSegmentos } = useContext(SegmentosContext);

  const [openModal, setOpenModal] = useState(false);
  const handleClickOpen = async (id) => {
    await GetUsuario(id);
    setOpenModal(true);
  };
  const handleClose = () => {
    setOpenModal(false);
  };

  const [modalUpdate, OpenModalUpdate] = useState(false);
  const [id_usuario, saveIdUsuario] = useState(null);
  const handleClickOpenEdit = (id) => {
    OpenModalUpdate(true);
    saveIdUsuario(id);
  };
  const handleClickCloseEdit = () => {
    OpenModalUpdate(false);
    saveIdUsuario(null);
  };

  const [modalAdd, setOpenModalAdd] = useState(false);
  const handleClickOpenAdd = () => {
    setOpenModalAdd(true);
  };
  const handleClickCloseAdd = () => {
    setOpenModalAdd(false);
  };

  useEffect(() => {
    GetRoles();
    GetSegmentos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      minWidth: 85,
    },
    {
      field: "collaborator_number",
      headerName: "Número de colaborador",
      flex: 0.9,
      align: "center",
      headerAlign: "center",
      minWidth: 165,
    },
    {
      field: "name",
      headerName: "Nombre completo",
      flex: 1.2,
      align: "center",
      headerAlign: "center",
      minWidth: 180,
    },
    {
      field: "email",
      headerName: "Correo electrónico",
      flex: 1.2,
      align: "center",
      headerAlign: "center",
      minWidth: 190,
    },
    {
      field: "rol",
      headerName: "Rol",
      flex: 0.9,
      align: "center",
      headerAlign: "center",
      minWidth: 140,
      valueGetter: (_, row) => row.role?.name ?? "N/A",
    },
    {
      field: "manager",
      headerName: "Manager de",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 170,
      valueGetter: (_, row) => row.manager?.name ?? "Sin manager",
    },
    {
      field: "segment",
      headerName: "Segmento",
      flex: 0.8,
      align: "center",
      headerAlign: "center",
      minWidth: 130,
      valueGetter: (_, row) => row.segment?.name ?? "Sin segmento",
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
        tableId="usuarios"
        title="Lista de usuarios"
        subtitle="Administración de usuarios y gerentes regionales"
        icon={<GroupIcon />}
        rows={rows}
        columns={columns}
        exportName="Usuarios"
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleClickOpenAdd}
          >
            Nuevo usuario
          </Button>
        }
      />
      <ModalDetalleUsuarios
        open={openModal}
        handleClose={handleClose}
        usuario={usuario}
      />

      {id_usuario !== null && (
        <EditUsuarios
          open={modalUpdate}
          handleClose={handleClickCloseEdit}
          id={id_usuario}
          roles={roles}
          rows={rows}
          segmentos={segmentos}
        />
      )}

      <AddUsuarios
        open={modalAdd}
        handleClose={handleClickCloseAdd}
        roles={roles}
        rows={rows}
        segmentos={segmentos}
      />
    </>
  );
}
