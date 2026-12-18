type URLParams = Record<string, string | number | boolean | null | undefined>;

export default function urlWithParams(url: string, params: URLParams): string {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value != null) {
      query.append(key, String(value));
    }
  }

  if (!query.size) {
    return url;
  }

  const hashIndex = url.indexOf('#');
  const base = hashIndex < 0 ? url : url.slice(0, hashIndex);
  const hash = hashIndex < 0 ? '' : url.slice(hashIndex);
  const separator = base.includes('?') ? (/[?&]$/.test(base) ? '' : '&') : '?';

  return `${base}${separator}${query}${hash}`;
}
