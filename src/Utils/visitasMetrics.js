import { dateFormatter } from "./dateFormatter";

export const VISIT_TYPE_OPTIONS = [
  { value: "cliente_directo", label: "Cliente directo" },
  { value: "distribuidor", label: "Distribuidor" },
];

export const TIPO_VISITA_OPTIONS = [
  { value: "presentacion_comercial", label: "Presentación comercial" },
  { value: "capacitacion_operativa", label: "Capacitación operativa" },
  { value: "capacitacion_producto", label: "Capacitación producto" },
  { value: "acompanamiento_comercial", label: "Acompañamiento comercial" },
  { value: "operativa", label: "Operativa" },
  { value: "capacitacion", label: "Capacitación" },
  { value: "otro", label: "Otro" },
];

export const VISIT_TYPE_MAP = Object.fromEntries(
  VISIT_TYPE_OPTIONS.map((item) => [item.value, item.label]),
);

export const TIPO_VISITA_MAP = Object.fromEntries(
  TIPO_VISITA_OPTIONS.map((item) => [item.value, item.label]),
);

const MESES_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

/**
 * Normaliza una cadena de fecha a YYYY-MM-DD (sin desfase de zona horaria).
 */
export const normalizeDateOnly = (dateStr) => {
  if (!dateStr || typeof dateStr !== "string") return "";
  const clean = dateStr.trim().split(/[T ]/)[0];
  return /^\d{4}-\d{2}-\d{2}$/.test(clean) ? clean : "";
};

/**
 * Obtiene la clave mensual YYYY-MM a partir de fecha_inicio (o created_at como respaldo).
 */
export const getVisitMonthKey = (row) => {
  const start = normalizeDateOnly(row?.fecha_inicio) || normalizeDateOnly(row?.created_at);
  return start ? start.slice(0, 7) : "";
};

/**
 * Convierte "2026-01" en "Enero 2026".
 */
export const formatMonthLabel = (monthKey) => {
  if (!monthKey || monthKey === "all") return "Todo el historial";
  const [yearStr, monthStr] = String(monthKey).split("-");
  const monthIdx = Number(monthStr) - 1;
  if (!yearStr || Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return monthKey;
  }
  return `${MESES_ES[monthIdx]} ${yearStr}`;
};

/**
 * Regla de negocio:
 *  - Cliente directo = 1 cliente visitado
 *  - Distribuidor = total de clientes registrados en Datos de Acompañamiento (leads)
 */
export const getClientesVisitados = (row) => {
  if (!row) return 0;
  if (typeof row.clientes_visitados === "number" && !Number.isNaN(row.clientes_visitados)) {
    return row.clientes_visitados;
  }
  if (row.visit_type === "cliente_directo") {
    return 1;
  }
  if (row.visit_type === "distribuidor") {
    const count = row.distributor_visit?.leads_count;
    if (count !== undefined && count !== null && !Number.isNaN(Number(count))) {
      return Number(count);
    }
    if (Array.isArray(row.distributor_visit?.leads)) {
      return row.distributor_visit.leads.length;
    }
    return 0;
  }
  return 0;
};

/**
 * Devuelve todos los días calendario (YYYY-MM-DD) cubiertos por [fecha_inicio, fecha_fin].
 */
export const getVisitDateKeys = (row) => {
  const startStr = normalizeDateOnly(row?.fecha_inicio);
  if (!startStr) return [];
  const endStr = normalizeDateOnly(row?.fecha_fin) || startStr;

  const [sy, sm, sd] = startStr.split("-").map(Number);
  const [ey, em, ed] = endStr.split("-").map(Number);

  const startDate = new Date(Date.UTC(sy, sm - 1, sd));
  const endDate = new Date(Date.UTC(ey, em - 1, ed));

  if (Number.isNaN(startDate.getTime())) return [];
  if (Number.isNaN(endDate.getTime()) || endDate < startDate) {
    return [startStr];
  }

  const keys = [];
  const cursor = new Date(startDate);
  let safety = 0;

  while (cursor <= endDate && safety < 366) {
    keys.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    safety += 1;
  }

  return keys;
};

/**
 * Duración en días calendario de una visita individual.
 */
export const getDiasVisita = (row) => {
  const keys = getVisitDateKeys(row);
  return keys.length > 0 ? keys.length : 1;
};

export const getDestinatarioVisita = (row) => {
  if (!row) return "Sin información";
  if (row.visit_type === "cliente_directo") {
    return row.client_visit?.razon_social || "Sin cliente";
  }
  if (row.visit_type === "distribuidor") {
    return row.distributor_visit?.distribuidor || "Sin distribuidor";
  }
  return "Sin información";
};

export const getFechaVisitaTexto = (row) => {
  const inicio = dateFormatter(row?.fecha_inicio);
  const fin = dateFormatter(row?.fecha_fin);
  if (!row?.fecha_fin || row.fecha_inicio === row.fecha_fin) {
    return inicio;
  }
  return `${inicio} - ${fin}`;
};

/**
 * Filtra la lista de visitas por clave mensual YYYY-MM (o devuelve todas si es "all").
 */
export const filterVisitasByMonth = (visitas = [], monthKey = "all") => {
  const list = Array.isArray(visitas) ? visitas : [];
  if (!monthKey || monthKey === "all") return list;
  return list.filter((v) => getVisitMonthKey(v) === monthKey);
};

/**
 * Genera el listado de meses disponibles ordenados del más reciente al más antiguo.
 */
export const getAvailableMonths = (visitas = []) => {
  const set = new Set();
  (Array.isArray(visitas) ? visitas : []).forEach((v) => {
    const mk = getVisitMonthKey(v);
    if (mk) set.add(mk);
  });

  return Array.from(set)
    .sort((a, b) => b.localeCompare(a))
    .map((key) => ({
      value: key,
      label: formatMonthLabel(key),
    }));
};

/**
 * Agrupa métricas por gerente regional usando días calendario únicos en campo.
 */
export const aggregateVisitasByRegional = (visitas = []) => {
  const map = new Map();

  (Array.isArray(visitas) ? visitas : []).forEach((v) => {
    const key = v?.user_id ?? v?.user?.id ?? v?.user?.email ?? "sin_regional";
    if (!map.has(key)) {
      map.set(key, {
        key: String(key),
        userId: v?.user_id ?? v?.user?.id ?? null,
        nombre: v?.user?.name?.trim() || "Sin regional asignado",
        email: v?.user?.email?.trim() || "",
        segmentosSet: new Set(),
        uniqueDaysSet: new Set(),
        totalVisitas: 0,
        visitasDirecto: 0,
        visitasDistribuidor: 0,
        clientesVisitados: 0,
      });
    }

    const entry = map.get(key);
    entry.totalVisitas += 1;
    if (v?.visit_type === "cliente_directo") {
      entry.visitasDirecto += 1;
    } else if (v?.visit_type === "distribuidor") {
      entry.visitasDistribuidor += 1;
    }

    entry.clientesVisitados += getClientesVisitados(v);

    if (v?.segment?.name) {
      entry.segmentosSet.add(v.segment.name);
    }

    getVisitDateKeys(v).forEach((d) => entry.uniqueDaysSet.add(d));
  });

  return Array.from(map.values())
    .map((item) => ({
      key: item.key,
      userId: item.userId,
      nombre: item.nombre,
      email: item.email,
      segmentos:
        item.segmentosSet.size > 0
          ? Array.from(item.segmentosSet).join(", ")
          : "Sin segmento",
      totalVisitas: item.totalVisitas,
      visitasDirecto: item.visitasDirecto,
      visitasDistribuidor: item.visitasDistribuidor,
      diasEnCampo: item.uniqueDaysSet.size,
      clientesVisitados: item.clientesVisitados,
    }))
    .sort(
      (a, b) =>
        b.totalVisitas - a.totalVisitas ||
        b.clientesVisitados - a.clientesVisitados ||
        a.nombre.localeCompare(b.nombre, "es"),
    );
};
