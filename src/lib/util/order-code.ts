/**
 * Formats an internal numeric order display ID into the corporate ZK Home code:
 * e.g. 10 (in 2026) -> "ZK-HOME#2026/10", in 2027 -> "ZK-HOME#2027/10".
 */
export function formatOrderCode(
  raw: unknown,
  createdAt?: string | Date | null
): string {
  const value = String(raw ?? "").trim()
  if (!value) return ""
  if (/^ZK-HOME#\d{4}\//i.test(value)) return value.toUpperCase()

  const numericMatch = value.match(/^#?(\d+)$/)
  if (numericMatch) {
    const parsedDate = createdAt ? new Date(createdAt) : null
    const year =
      parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate.getFullYear()
        : new Date().getFullYear()
    return `ZK-HOME#${year}/${numericMatch[1]}`
  }

  return value
}
