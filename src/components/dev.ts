const warned = new Set<string>();

/** Warns once per message outside production builds. */
export function devWarn(message: string): void {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === "production" || warned.has(message)) return;
  warned.add(message);
  console.warn(`superpos: ${message}`);
}
