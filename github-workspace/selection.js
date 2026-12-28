// Selection is separate from discovery. Nothing is selected automatically.
export function createSelection() {
  const selected = new Set();
  return {
    select(id, accessibleIds) {
      if (!Number.isSafeInteger(id) || !accessibleIds.includes(id)) {
        throw new Error('Repository is not accessible.');
      }
      selected.add(id);
    },
    remove(id) { selected.delete(id); },
    list() { return [...selected]; },
    clear() { selected.clear(); }
  };
}
