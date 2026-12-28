// Reference allowances from GitHub's published plan table (December 2026).
// These do not establish the actual account plan or the current consumption.
export const plans = {
  free: { label: 'GitHub Free (personal)', coreHours: 120, codespaceStorage: 15, actionsComputeUsd: 12, actionsStorageGb: 0.5 },
  pro: { label: 'GitHub Pro', coreHours: 180, codespaceStorage: 20, actionsComputeUsd: 18, actionsStorageGb: 1 },
  organization: { label: 'GitHub Free (organization)', coreHours: 0, codespaceStorage: 0, actionsComputeUsd: 12, actionsStorageGb: 0.5 },
  team: { label: 'GitHub Team', coreHours: 0, codespaceStorage: 0, actionsComputeUsd: 18, actionsStorageGb: 2 },
  enterprise: { label: 'GitHub Enterprise Cloud', coreHours: 0, codespaceStorage: 0, actionsComputeUsd: 300, actionsStorageGb: 50 }
};

export function manualUsage(input = {}) {
  const output = { plan: Object.hasOwn(plans, input.plan) ? input.plan : '', recordedAt: new Date().toISOString() };
  for (const field of ['coreHours', 'codespaceStorage', 'actionsComputeUsd', 'actionsStorageGb', 'machineCores', 'spendingUsd']) {
    const value = input[field];
    if (value === '' || value == null) output[field] = null;
    else {
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0 || number > 1e9 || (field === 'machineCores' && (!Number.isInteger(number) || !number))) {
        throw new Error('Invalid usage value for ' + field + '.');
      }
      output[field] = number;
    }
  }
  output.resetDate = input.resetDate && /^\d{4}-\d{2}-\d{2}$/.test(input.resetDate) ? input.resetDate : null;
  return output;
}

export function usageSummary(input) {
  const allowance = Object.hasOwn(plans, input?.plan) ? plans[input.plan] : null;
  const remaining = {};
  for (const field of ['coreHours', 'codespaceStorage', 'actionsComputeUsd', 'actionsStorageGb']) {
    remaining[field] = allowance && input[field] != null ? Math.max(0, allowance[field] - input[field]) : null;
  }
  return {
    manual: input || null, allowance, remaining,
    machineHours: remaining.coreHours != null && input?.machineCores ? remaining.coreHours / input.machineCores : null,
    warnings: allowance ? Object.keys(remaining).filter(field => allowance[field] > 0 && input[field] != null && input[field] >= allowance[field] * 0.85) : []
  };
}
