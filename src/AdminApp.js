import React from "react";
import AppRouter from "./Routes/AppRouter";
import AuthState from "./Context/Auth/AuthState";
import RolesState from "./Context/Roles/RolesState";
import UsuariosState from "./Context/Usuarios/UsuariosState";
import ModulosState from "./Context/Modulos/ModulosState";
import VisitasState from "./Context/Visitas/VisitasState";
import AcuerdosState from "./Context/Acuerdos/AcuerdosState";
import LogsState from "./Context/Logs/LogsState";
import SegmentosState from "./Context/Segmentos/SegmentosState";
import RagState from "./Context/Rag/RagState";

const AdminApp = () => {
  return (
    <AuthState>
      <RolesState>
        <UsuariosState>
          <ModulosState>
            <VisitasState>
              <AcuerdosState>
                <LogsState>
                  <SegmentosState>
                    <RagState>
                      <AppRouter />
                    </RagState>
                  </SegmentosState>
                </LogsState>
              </AcuerdosState>
            </VisitasState>
          </ModulosState>
        </UsuariosState>
      </RolesState>
    </AuthState>
  );
};

export default AdminApp;
