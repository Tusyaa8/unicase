const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const WEIGHTS = [1, 3, 5, 7, 11, 13, 17, 19] as const;
const CARD_REGEX =
  /^UCN-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]$/;

export function extractHealthCardCode(rawInput: string): string {
  const trimmed = rawInput.trim();
  const stripped = trimmed.startsWith("unicase:card:")
    ? trimmed.slice("unicase:card:".length)
    : trimmed;
  return stripped.trim().toUpperCase();
}

export function isValidHealthCardCode(rawInput: string): boolean {
  const normalized = extractHealthCardCode(rawInput);
  if (!CARD_REGEX.test(normalized)) {
    return false;
  }
  const core = normalized.slice(4, 8) + normalized.slice(9, 13);
  const actualCheck = normalized.slice(14, 15);
  let total = 0;
  for (let i = 0; i < 8; i += 1) {
    const val = ALPHABET.indexOf(core[i]);
    if (val < 0) return false;
    total += val * WEIGHTS[i];
  }
  const expectedCheck = ALPHABET[total % 32];
  return actualCheck === expectedCheck;
}
