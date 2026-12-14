import React, { useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Tooltip,
  Typography,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import TourIcon from "@mui/icons-material/Tour";
import { useNavigate } from "react-router-dom";
import { useForm, FormProvider } from "react-hook-form";

import StepInformacionGeneral from "./StepInformacionGeneral";
import ClienteDirectoSteps from "./ClienteDirectoSteps";
import DistribuidorSteps from "./DistribuidorSteps";
import useThemeTokens from "../../../Utils/useThemeTokens";

const stepInformacionGeneral = {  
  label: "Información General",
  component: StepInformacionGeneral,
  fields: [
    "visit_type",
    "tipo_visita",
    "objetivo",
    "logros_estrategia",
    "segment_id",
    "fecha_inicio",
    "fecha_fin",
  ],
};

const VisitaStepper = ({ onSubmit, defaultValues, mode = "create" }) => {
  const navigate = useNavigate();
  const { tint, surface, surfaceElevated, subtleBorder } = useThemeTokens();

  const methods = useForm({
    defaultValues,
    mode: "onChange",
  });

  const [activeStep, setActiveStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const visitType = methods.watch("visit_type");

  const steps = useMemo(() => {
    if (visitType === "cliente_directo") {
      return [stepInformacionGeneral, ...ClienteDirectoSteps];
    }
    if (visitType === "distribuidor") {
      return [stepInformacionGeneral, ...DistribuidorSteps];
    }
    return [stepInformacionGeneral];
  }, [visitType]);

  useEffect(() => {
    if (defaultValues) {
      methods.reset(defaultValues);
    }
  }, [defaultValues, methods]);

  useEffect(() => {
    if (activeStep > steps.length - 1) {
      setActiveStep(0);
    }
  }, [steps, activeStep]);

  const nextStep = async () => {
    const { fields } = steps[activeStep];
    const valid = await methods.trigger(fields);
    if (!valid) return;
    setActiveStep((prev) => prev + 1);
  };

  const backStep = () => {
    setActiveStep((prev) => prev - 1);
  };

  const goToStep = (index) => {
    if (mode === "edit") {
      setActiveStep(index);
    }
  };

  const guardar = async (data) => {
    if (isSubmitting) return;

    const formData = new FormData();

    Object.entries(data).forEach(([key, value]) => {
      if (value === null || value === undefined) {
        return;
      }

      if (value instanceof File) {
        formData.append(key, value);
        return;
      }

      if (key === "evidencias") {
        value.forEach((item, index) => {
          if (item.file instanceof File) {
            formData.append(`evidencias[${index}]`, item.file);
          }
          if (item.id) {
            formData.append("evidencias_existentes[]", item.id);
          }
        });
        return;
      }

      if (typeof value === "object") {
        formData.append(key, JSON.stringify(value));
        return;
      }

      formData.append(key, value);
    });

    setIsSubmitting(true);

    try {
      await onSubmit(formData);
    } catch (error) {
      console.error("Error al guardar la visita:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const StepComponent = steps[activeStep]?.component;
  const currentStepLabel = steps[activeStep]?.label || "";

  return (
    <Box
      sx={{
        px: { xs: 2, sm: 3, md: 4 },
        py: { xs: 2.5, md: 3.5 },
        maxWidth: 1280,
        width: "100%",
        mx: "auto",
      }}
    >
      <FormProvider {...methods}>
        <Paper
          elevation={0}
          sx={{
            borderRadius: 3,
            backgroundColor: surface,
            border: `1px solid ${subtleBorder}`,
            overflow: "hidden",
          }}
        >
          {/* ===== Encabezado del Formulario ===== */}
          <Box
            sx={{
              px: { xs: 2.5, sm: 3.5 },
              py: 2.25,
              backgroundColor: surfaceElevated,
              borderBottom: `1px solid ${subtleBorder}`,
              display: "flex",
              flexWrap: "wrap",
              gap: 2,
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Stack direction="row" spacing={1.75} alignItems="center">
              <Tooltip title="Volver al listado de visitas">
                <IconButton
                  onClick={() => navigate("/Visitas")}
                  sx={{
                    border: `1px solid ${subtleBorder}`,
                    borderRadius: 2,
                    color: "text.primary",
                  }}
                >
                  <ArrowBackRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>

              <Avatar
                variant="rounded"
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 2,
                  bgcolor: tint(0.15),
                  color: "primary.main",
                }}
              >
                <TourIcon />
              </Avatar>

              <Box>
                <Typography variant="h6" fontWeight={800} color="text.primary">
                  {mode === "edit"
                    ? `Editar visita comercial${defaultValues?.id ? ` #${defaultValues.id}` : ""}`
                    : "Nueva visita comercial"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {currentStepLabel || "Completa los datos del reporte"}
                </Typography>
              </Box>
            </Stack>

            <Chip
              label={`Paso ${activeStep + 1} de ${steps.length}`}
              color="primary"
              variant="outlined"
              sx={{ fontWeight: 700 }}
            />
          </Box>

          {/* ===== Stepper Responsivo ===== */}
          <Box
            sx={{
              px: { xs: 2, sm: 3.5 },
              py: 2.5,
              overflowX: "auto",
              borderBottom: `1px solid ${subtleBorder}`,
            }}
          >
            <Stepper
              activeStep={activeStep}
              alternativeLabel
              sx={{ minWidth: steps.length > 3 ? 560 : "auto" }}
            >
              {steps.map((step, index) => (
                <Step key={step.label}>
                  <StepLabel
                    onClick={() => goToStep(index)}
                    sx={{
                      cursor: mode === "edit" ? "pointer" : "default",
                      "&:hover .MuiStepLabel-label": {
                        color: mode === "edit" ? "primary.main" : "inherit",
                      },
                    }}
                  >
                    {step.label}
                  </StepLabel>
                </Step>
              ))}
            </Stepper>
          </Box>

          {/* ===== Contenido del Step ===== */}
          <Box sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Box sx={{ minHeight: 240 }}>
              {StepComponent ? (
                <StepComponent mode={mode} />
              ) : (
                <Typography color="text.secondary">
                  Selecciona el tipo de visita para continuar.
                </Typography>
              )}
            </Box>

            <Divider sx={{ my: 3, borderColor: subtleBorder }} />

            {/* ===== Botones de Navegación ===== */}
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
            >
              <Button
                variant="outlined"
                disabled={activeStep === 0 || isSubmitting}
                onClick={backStep}
                sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
              >
                Atrás
              </Button>

              {activeStep === steps.length - 1 ? (
                <Button
                  variant="contained"
                  onClick={methods.handleSubmit(guardar)}
                  disabled={isSubmitting}
                  startIcon={
                    isSubmitting ? (
                      <CircularProgress size={18} color="inherit" />
                    ) : null
                  }
                  sx={{
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 700,
                    px: 3,
                  }}
                >
                  {isSubmitting
                    ? "Guardando..."
                    : mode === "edit"
                      ? "Actualizar visita"
                      : "Guardar visita"}
                </Button>
              ) : (
                <Button
                  variant="contained"
                  onClick={nextStep}
                  disabled={(activeStep === 0 && !visitType) || isSubmitting}
                  sx={{
                    borderRadius: 2,
                    textTransform: "none",
                    fontWeight: 700,
                    px: 3,
                  }}
                >
                  Siguiente
                </Button>
              )}
            </Stack>
          </Box>
        </Paper>
      </FormProvider>
    </Box>
  );
};

export default VisitaStepper;
