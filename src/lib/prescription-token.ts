const RX_TOKEN_REGEX = /\b(rx_[0-9a-f]{32,64})\b/i;

/**
 * Extracts a prescription token from a scanned Code128 barcode or QR code.
 * Supports:
 *   - "/rx/rx_..."
 *   - "https://example.com/rx/rx_..."
 *   - "rx_..."
 */
export function extractPrescriptionToken(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const pathMatch = trimmed.match(/\/rx\/([a-zA-Z0-9_-]{16,128})/i);
  if (pathMatch?.[1]) {
    return pathMatch[1].trim().toLowerCase();
  }

  const tokenMatch = trimmed.match(RX_TOKEN_REGEX);
  if (tokenMatch?.[1]) {
    return tokenMatch[1].trim().toLowerCase();
  }

  return null;
}

export function buildPrescriptionPath(token: string): string {
  return `/rx/${encodeURIComponent(token.trim())}`;
}
