import { GET_USER, LOGIN_SUCCESS, LOGIN_ERROR } from "../../Types/Index";

const AuthReducer = (state, action) => {
  switch (action.type) {
    case GET_USER:
      return {
        ...state,
        authenticated: true,
        usuario: action.payload,
        user: action.payload,
        loading: false,
        errorAuth: null,
        sessionExpired: false,
      };
    case LOGIN_SUCCESS:
      return {
        ...state,
        token: action.payload?.token ?? state.token,
        authenticated: true,
        loading: false,
        errorAuth: null,
        sessionExpired: false,
      };
    case LOGIN_ERROR:
      return {
        ...state,
        authenticated: false,
        token: null,
        usuario: {},
        user: {},
        loading: false,
        errorAuth: action.payload?.message || "No está autenticado",
        sessionExpired: Boolean(action.payload?.sessionExpired),
      };
    default:
      return state;
  }
};

export default AuthReducer;