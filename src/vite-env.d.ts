/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WHOISJSON_API_BASE?: string
  readonly VITE_WHOISJSON_TOKEN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
