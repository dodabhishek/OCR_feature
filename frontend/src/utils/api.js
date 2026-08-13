import axios from "axios";
import { API_BASE_URL } from "../constants";

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const projectAPI = {
  list: async () => {
    const res = await api.get("/projects");
    return res.data;
  },
  create: async (name, schemaKeys = []) => {
    const res = await api.post("/projects", { name, schemaKeys });
    return res.data;
  },
  uploadAsset: async (projectId, file, engine = "easyocr-v1.7") => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("engine", engine);
    const res = await api.post(`/projects/${projectId}/upload`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return res.data;
  },
  getAssets: async (projectId) => {
    const res = await api.get(`/projects/${projectId}/assets`);
    return res.data;
  },
  exportData: async (projectId) => {
    const res = await api.get(`/projects/${projectId}/export`);
    return res.data;
  },
};

export const assetAPI = {
  get: async (assetId) => {
    const res = await api.get(`/assets/${assetId}`);
    return res.data;
  },
  updateAnnotations: async (assetId, annotations) => {
    const res = await api.post(`/assets/${assetId}/annotations`, {
      annotations,
    });
    return res.data;
  },
};

export default api;
