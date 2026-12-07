import React, { useContext, useState } from "react";
import { Button } from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import AddIcon from "@mui/icons-material/Add";
import SegmentIcon from "@mui/icons-material/Segment";
import { GridActionsCellItem } from "@mui/x-data-grid";
import AppDataGrid from "./AppDataGrid";
import ModalDetalleSegmentos from "../Modals/ModalDetalleSegmentos";
import SegmentosContext from "../../Context/Segmentos/SegmentosContext";
import { dateFormatter } from "../../Utils/dateFormatter";
import EditSegmentos from "../../Moduls/Segmentos/EditSegmentos";
import AddSegmentos from "../../Moduls/Segmentos/AddSegmentos";
import { EstadoChip } from "../../Utils/EstadoChip";

export default function TableSegmentos({ rows = [] }) {
  const { segmento, GetSegmento } = useContext(SegmentosContext);
  const role_id = localStorage.getItem("role_id");

  const [openModal, setOpenModal] = useState(false);
  const handleClickOpen = async (id) => {
    await GetSegmento(id);
    setOpenModal(true);
  };
  const handleClose = () => {
    setOpenModal(false);
  };

  const [modalUpdate, OpenModalUpdate] = useState(false);
  const [id_segmento, saveIdSegmento] = useState(null);
  const handleClickOpenEdit = (id) => {
    OpenModalUpdate(true);
    saveIdSegmento(id);
  };
  const handleClickCloseEdit = () => {
    OpenModalUpdate(false);
    saveIdSegmento(null);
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
      getActions: (params) => {
        const actions = [
          <GridActionsCellItem
            key="view"
            icon={<VisibilityIcon sx={{ color: "#42A5F5" }} />}
            label="Ver detalles"
            onClick={() => handleClickOpen(params.id)}
          />,
        ];
        if (role_id !== "4") {
          actions.push(
            <GridActionsCellItem
              key="edit"
              icon={<EditIcon sx={{ color: "#ed6c02" }} />}
              label="Editar"
              onClick={() => handleClickOpenEdit(params.id)}
            />,
          );
        }

        return actions;
      },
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
      headerName: "Segmento",
      flex: 1,
      align: "center",
      headerAlign: "center",
      minWidth: 140,
    },
    {
      field: "description",
      headerName: "Descripción",
      flex: 1.5,
      align: "center",
      headerAlign: "center",
      minWidth: 200,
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
        tableId="segmentos"
        title="Lista de segmentos"
        subtitle="Catálogo de segmentos comerciales"
        icon={<SegmentIcon />}
        rows={rows}
        columns={columns}
        exportName="Segmentos"
        actions={
          role_id !== "4" ? (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleClickOpenAdd}
            >
              Nuevo segmento
            </Button>
          ) : null
        }
      />
      <ModalDetalleSegmentos
        open={openModal}
        handleClose={handleClose}
        segmento={segmento}
      />

      {id_segmento !== null && (
        <EditSegmentos
          open={modalUpdate}
          handleClose={handleClickCloseEdit}
          id={id_segmento}
        />
      )}

      <AddSegmentos open={modalAdd} handleClose={handleClickCloseAdd} />
    </>
  );
}
