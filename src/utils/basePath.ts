export function getBasePath(): string {
  const raw = import.meta.env.BASE_URL || '/';
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '/') return '/';
  if (trimmed === '.' || trimmed === './') return './';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export function apiUrl(endpoint: string): string {
  const clean = endpoint.replace(/^\/+/, '');
  return `${getBasePath()}${clean}`;
}
