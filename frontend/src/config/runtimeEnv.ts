declare global {
  interface Window {
    __ENV__?: {
      VITE_API_URL?: string;
      VITE_API_BASE_URL?: string;
    };
  }
}

export function getApiBaseUrl(): string {
  const runtimeUrl =
    typeof window !== 'undefined'
      ? window.__ENV__?.VITE_API_URL || window.__ENV__?.VITE_API_BASE_URL || ''
      : '';

  const buildTimeUrl =
    import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '';

  return (runtimeUrl || buildTimeUrl).trim().replace(/\/$/, '');
}
