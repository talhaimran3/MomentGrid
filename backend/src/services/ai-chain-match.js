// Compare approved model order and limits, not JSON object property order.
// PostgreSQL JSONB can reorder keys when a workflow snapshot is persisted.
export function sameAIChain(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
  return left.every((entry, index) => {
    const other = right[index];
    return entry && other &&
      entry.provider === other.provider &&
      entry.model === other.model &&
      (entry.dailyTokenLimit ?? null) === (other.dailyTokenLimit ?? null) &&
      (entry.dailyRequestLimit ?? null) === (other.dailyRequestLimit ?? null);
  });
}
