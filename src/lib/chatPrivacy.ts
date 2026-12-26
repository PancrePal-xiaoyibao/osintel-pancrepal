export function redactLikelyApiKeys(text: string) {
  return text
    .replace(/\bsk-[A-Za-z0-9_-]{20,}\b/g, '[API key removed]')
    .replace(/\bAIza[0-9A-Za-z_-]{30,}\b/g, '[API key removed]')
    .replace(/\b(?:ghp_|github_pat_|xox[baprs]-)[A-Za-z0-9_-]{16,}\b/g, '[API key removed]')
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[API key removed]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]{12,}/gi, 'Bearer [API key removed]')
    .replace(/\b[A-Za-z0-9_-]{40,}\b/g, '[API key removed]')
    .replace(/\b((?:api[_-]?key|access[_-]?token|secret|bearer)\s*[:=]\s*['"]?)[A-Za-z0-9._~+/-]{12,}/gi, '$1[API key removed]');
}
