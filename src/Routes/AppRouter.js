import React, { useContext, useEffect, useRef } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { PrivateRouter } from "./PrivateRouter";
import AuthContext from "../Context/Auth/AuthContext";
import LoadingComponent from "../Components/Loading/LoadingComponent";
import {
  IS_JWT_AUTH,
  SESSION_CHECK_INTERVAL_MS,
  SESSION_CHECK_MIN_GAP_MS,
} from "../Config/AuthConfig";
import SuperAdminRoutes from "./SuperAdminRoutes";
import AdminRoutes from "./AdminRoutes";
import ManagerRoutes from "./ManagerRoutes";
import ConsultorRoutes from "./ConsultorRoutes";

const AppRouter = () => {
  const {
    authenticated,
    user,
    loading,
    AuthenticatedUser,
    loginExterno,
    initializeJwtSession,
    verifyIntranetSession,
  } = useContext(AuthContext);

  const authInitializedRef = useRef(false);
  const lastSessionCheckRef = useRef(Date.now());
  const [showLoader, setShowLoader] = React.useState(true);

  useEffect(() => {
    if (authInitializedRef.current) {
      return;
    }
    authInitializedRef.current = true;

    if (IS_JWT_AUTH) {
      initializeJwtSession();
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const collaboratorNumber = params.get("collaborator_number");

    if (collaboratorNumber) {
      loginExterno(collaboratorNumber);
    } else {
      AuthenticatedUser();
    }
  }, [AuthenticatedUser, initializeJwtSession, loginExterno]);

  useEffect(() => {
    if (!IS_JWT_AUTH || !authenticated) {
      return undefined;
    }

    lastSessionCheckRef.current = Date.now();

    const runSessionCheck = (force = false) => {
      if (document.visibilityState === "hidden") {
        return;
      }

      const now = Date.now();
      if (!force && now - lastSessionCheckRef.current < SESSION_CHECK_MIN_GAP_MS) {
        return;
      }

      lastSessionCheckRef.current = now;
      verifyIntranetSession();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        runSessionCheck(false);
      }
    };

    const handleWindowFocus = () => {
      runSessionCheck(false);
    };

    const intervalId = window.setInterval(() => {
      runSessionCheck(true);
    }, SESSION_CHECK_INTERVAL_MS);

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [authenticated, verifyIntranetSession]);

  useEffect(() => {
    if (loading) {
      setShowLoader(true);
      return undefined;
    }

    if (!authenticated) {
      setShowLoader(false);
      return undefined;
    }

    const hideTimer = setTimeout(() => setShowLoader(false), 950);
    return () => clearTimeout(hideTimer);
  }, [loading, authenticated]);

  const role_id = String(
    user?.user?.role_id ?? localStorage.getItem("role_id") ?? "",
  );
  let PrivateComponent = null;
  if (role_id === "1") PrivateComponent = SuperAdminRoutes;
  if (role_id === "2") PrivateComponent = AdminRoutes;
  if (role_id === "3") PrivateComponent = ManagerRoutes;
  if (role_id === "4") PrivateComponent = ConsultorRoutes;

  return (
    <>
      {!showLoader && (
        <Router>
          <Routes>
            {authenticated && PrivateComponent && (
              <Route path="/" element={<Navigate to="/Inicio" replace />} />
            )}

            {PrivateComponent && (
              <Route
                path="/*"
                element={
                  <PrivateRouter
                    component={PrivateComponent}
                    isAuthenticated={authenticated}
                  />
                }
              />
            )}
          </Routes>
        </Router>
      )}

      <AnimatePresence>
        {showLoader && <LoadingComponent key="app-loader" loading={loading} />}
      </AnimatePresence>
    </>
  );
};

export default AppRouter;