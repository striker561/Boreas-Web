/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Browser API base. Default `/api` (Vite proxy → local Boreas). */
  readonly VITE_BOREAS_API_URL?: string;
  /** Proxy upstream when API URL is `/api`. Default `http://127.0.0.1:8000`. */
  readonly VITE_BOREAS_PROXY_TARGET?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
