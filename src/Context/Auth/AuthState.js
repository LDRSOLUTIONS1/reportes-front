import React, { useCallback, useEffect, useReducer } from "react";
import Swal from "sweetalert2";
import AuthContext from "./AuthContext";
import AuthReducer from "./AuthReducer";
import clientAxios from "../../Config/Axios";
import tokenAuth from "../../Config/TokenAuth";
import { IS_JWT_AUTH } from "../../Config/AuthConfig";
import {
  clearStoredSession,
  isHandlingSessionTermination,
  subscribeSessionExpired,
  triggerSessionExpired,
} from "../../Config/SessionManager";

import { GET_USER, LOGIN_SUCCESS, LOGIN_ERROR } from "../../Types/Index";

const AuthState = (props) => {
  const initialState = {
    token: localStorage.getItem("token"),
    authenticated: false,
    usuario: {},
    user: {},
    loading: true,
    success: false,
    errorAuth: null,
    sessionExpired: false,
  };

  const [state, dispatch] = useReducer(AuthReducer, initialState);

  useEffect(() => {
    return subscribeSessionExpired((message) => {
      dispatch({
        type: LOGIN_ERROR,
        payload: { message, sessionExpired: true },
      });
    });
  }, []);

  const fetchAuthenticatedUser = useCallback(async () => {
    const { data } = await clientAxios.get("/user", {
      _skipSessionInterceptor: true,
    });

    localStorage.setItem("role_id", data.user.role_id);
    localStorage.setItem("id", data.user.id);

    dispatch({
      type: GET_USER,
      payload: data,
    });

    return data;
  }, []);

  const loginWithIntranetCookie = useCallback(async () => {
    try {
      const { data } = await clientAxios.post("/login", null, {
        _skipSessionInterceptor: true,
      });

      localStorage.setItem("token", data.token);
      tokenAuth(data.token);

      await fetchAuthenticatedUser();
    } catch (error) {
      const status = error?.response?.status;
      const code = error?.response?.data?.code;
      const message = error?.response?.data?.message;

      if (status === 401 || code === "INTRANET_SESSION_EXPIRED") {
        triggerSessionExpired(message);
        return;
      }

      clearStoredSession();
      dispatch({
        type: LOGIN_ERROR,
        payload: {
          message: message || "No se pudo conectar con el servidor.",
          sessionExpired: false,
        },
      });

      Swal.fire({
        icon: "error",
        title: "Error de conexión",
        text:
          message ||
          "No fue posible validar tu sesión con el servidor. Intenta nuevamente.",
        confirmButtonText: "Reintentar",
        confirmButtonColor: "#1976d2",
        allowOutsideClick: false,
        didOpen: () => {
          const container = Swal.getContainer();
          if (container) {
            container.style.zIndex = "3000";
          }
        },
      }).then(() => {
        window.location.reload();
      });
    }
  }, [fetchAuthenticatedUser]);

  const initializeJwtSession = useCallback(async () => {
    const existingToken = localStorage.getItem("token");

    if (existingToken) {
      tokenAuth(existingToken);

      try {
        await fetchAuthenticatedUser();
        return;
      } catch (error) {
        const code = error?.response?.data?.code;
        const message = error?.response?.data?.message;

        if (code === "INTRANET_SESSION_EXPIRED") {
          triggerSessionExpired(message);
          return;
        }

        clearStoredSession();
      }
    }

    await loginWithIntranetCookie();
  }, [fetchAuthenticatedUser, loginWithIntranetCookie]);

  const AuthenticatedUser = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      clearStoredSession();
      dispatch({ type: LOGIN_ERROR });
      return;
    }

    tokenAuth(token);

    try {
      await fetchAuthenticatedUser();
    } catch (error) {
      clearStoredSession();
      dispatch({ type: LOGIN_ERROR });
    }
  }, [fetchAuthenticatedUser]);

  const loginExterno = useCallback(
    async (collaborator_number) => {
      if (!collaborator_number && IS_JWT_AUTH) {
        await initializeJwtSession();
        return;
      }

      try {
        const { data } = await clientAxios.post(
          `/login/${collaborator_number}`,
          null,
          { _skipSessionInterceptor: true },
        );

        localStorage.setItem("token", data.token);
        tokenAuth(data.token);

        dispatch({
          type: LOGIN_SUCCESS,
          payload: data,
        });

        await AuthenticatedUser();
      } catch (error) {
        clearStoredSession();
        dispatch({ type: LOGIN_ERROR });
      }
    },
    [AuthenticatedUser, initializeJwtSession],
  );

  const verifyIntranetSession = useCallback(async () => {
    if (!IS_JWT_AUTH || isHandlingSessionTermination()) {
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      triggerSessionExpired();
      return;
    }

    tokenAuth(token);

    try {
      await clientAxios.get("/session/check");
    } catch (error) {
      // Los errores 401 ya son atendidos por el interceptor global de Axios.
      // Errores transitorios de red no deben expulsar al usuario.
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token: state.token,
        authenticated: state.authenticated,
        usuario: state.usuario,
        user: state.user,
        success: state.success,
        loading: state.loading,
        errorAuth: state.errorAuth,
        sessionExpired: state.sessionExpired,
        AuthenticatedUser,
        loginExterno,
        initializeJwtSession,
        verifyIntranetSession,
      }}
    >
      {props.children}
    </AuthContext.Provider>
  );
};

export default AuthState;