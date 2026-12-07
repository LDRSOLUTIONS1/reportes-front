import Swal from "sweetalert2";
import { INTRANET_LOGIN_URL } from "./AuthConfig";

let handlingSessionTermination = false;
let authHeaderCleaner = null;
const sessionExpiredListeners = new Set();

export const setAuthHeaderCleaner = (cleaner) => {
  authHeaderCleaner = cleaner;
};

export const subscribeSessionExpired = (listener) => {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
};

export const isHandlingSessionTermination = () => handlingSessionTermination;

export const clearStoredSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("role_id");
  localStorage.removeItem("id");

  if (typeof authHeaderCleaner === "function") {
    authHeaderCleaner();
  }
};

const notifySessionExpired = (message) => {
  sessionExpiredListeners.forEach((listener) => {
    try {
      listener(message);
    } catch (e) {
      // Evitar que un error en un listener bloquee la redirección
    }
  });
};

const applyTopZIndex = () => {
  const container = Swal.getContainer();
  if (container) {
    container.style.zIndex = "3000";
  }
};

export const triggerSessionExpired = (customMessage) => {
  if (handlingSessionTermination) {
    return;
  }

  handlingSessionTermination = true;

  const message =
    customMessage ||
    "Tu sesión ha expirado. Inicia sesión nuevamente para continuar.";

  clearStoredSession();
  notifySessionExpired(message);

  Swal.fire({
    icon: "warning",
    title: "Sesión expirada",
    text: message,
    confirmButtonText: "Iniciar sesión",
    confirmButtonColor: "#1976d2",
    allowOutsideClick: false,
    allowEscapeKey: false,
    allowEnterKey: true,
    timer: 6000,
    timerProgressBar: true,
    didOpen: applyTopZIndex,
  }).then(() => {
    window.location.replace(INTRANET_LOGIN_URL);
  });
};

export const triggerSessionUserChanged = () => {
  if (handlingSessionTermination) {
    return;
  }

  handlingSessionTermination = true;

  const message =
    "Se detectó un cambio de usuario en la intranet. Actualizando tu sesión...";

  clearStoredSession();
  notifySessionExpired(message);

  Swal.fire({
    icon: "info",
    title: "Cambio de sesión detectado",
    text: message,
    confirmButtonText: "Continuar",
    confirmButtonColor: "#1976d2",
    allowOutsideClick: false,
    allowEscapeKey: false,
    timer: 2500,
    timerProgressBar: true,
    didOpen: applyTopZIndex,
  }).then(() => {
    window.location.reload();
  });
};