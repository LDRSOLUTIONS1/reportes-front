import axios from "axios";
import { IS_JWT_AUTH } from "./AuthConfig";
import {
  setAuthHeaderCleaner,
  triggerSessionExpired,
  triggerSessionUserChanged,
} from "./SessionManager";

const clientAxios = axios.create({
  baseURL: process.env.REACT_APP_BACKEND_URL,
  withCredentials: true,
});

setAuthHeaderCleaner(() => {
  delete clientAxios.defaults.headers.Authorization;
});

clientAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const code = error?.response?.data?.code;
    const skipInterceptor = Boolean(error?.config?._skipSessionInterceptor);

    if (IS_JWT_AUTH && !skipInterceptor && status === 401) {
      if (code === "INTRANET_USER_MISMATCH") {
        triggerSessionUserChanged();
        return new Promise(() => { });
      }

      triggerSessionExpired(error?.response?.data?.message);
      return new Promise(() => { });
    }

    return Promise.reject(error);
  },
);

export default clientAxios;