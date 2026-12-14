import clienteAxios from "./Axios";

export default async function MethodGet(url, data) {
  return await clienteAxios.get(url, {
    params: data,
  });
}

export async function MethodGetPDF(url, data = {}, config = {}) {
  return await clienteAxios.get(url, {
    params: data,
    ...config,
  });
}

export async function MethodPost(url, data, config = {}) {
  return await clienteAxios.post(url, data, config);
}

export async function MethodPut(url, data, config = {}) {
  return await clienteAxios.put(url, data, config);
}

export async function MethodPatch(url, data) {
  return await clienteAxios.patch(url, data);
}

export async function MethodDelete(url) {
  return await clienteAxios.delete(url);
}
