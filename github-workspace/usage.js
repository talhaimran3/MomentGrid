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
  for (const field of ['coreHours', 'codespaceStorage', 'actionsComputeUsd', 'actionsStorageGb', 'machineCores', 'spendingUsd', 'codespacesAllowanceGbMonth']) {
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


const CODESPACES_STORAGE_SKUS = new Set([
  'codespaces_storage',
  'codespaces_prebuild_storage'
]);

function numericValue(value) {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function sumOptional(items, field) {
  const values = items.map(item => numericValue(item[field]));
  return values.every(value => value !== null)
    ? values.reduce((total, value) => total + value, 0)
    : null;
}

export function codespacesStorageUsage(report, allowanceGbMonth = 15, requestedPeriod = null) {
  if (!report || !Array.isArray(report.usageItems)) {
    throw new Error('GitHub returned an unexpected billing usage response.');
  }

  const allowance = numericValue(allowanceGbMonth);
  const timePeriod = {
    ...(requestedPeriod || {}),
    ...(report.timePeriod || {})
  };
  const checkedAt = new Date().toISOString();
  const items = report.usageItems.filter(item =>
    String(item?.product || '').toLowerCase() === 'codespaces' &&
    CODESPACES_STORAGE_SKUS.has(String(item?.sku || '').toLowerCase())
  );

  if (!items.length) {
    return {
      status: 'no_data',
      usedGbMonth: null,
      allowanceGbMonth: allowance,
      remainingGbMonth: null,
      percentUsed: null,
      timePeriod,
      breakdown: [],
      checkedAt
    };
  }

  const unsupportedUnits = [...new Set(items
    .map(item => String(item.unitType || ''))
    .filter(unit => !['gbmonth', 'gbmonths'].includes(unit.toLowerCase().replace(/[^a-z]/g, ''))))];

  if (unsupportedUnits.length) {
    return {
      status: 'unsupported_unit',
      usedGbMonth: null,
      allowanceGbMonth: allowance,
      remainingGbMonth: null,
      percentUsed: null,
      unsupportedUnits,
      timePeriod,
      breakdown: [],
      checkedAt
    };
  }

  const quantities = items.map(item => numericValue(item.grossQuantity));
  if (quantities.some(value => value === null)) {
    return {
      status: 'incomplete',
      usedGbMonth: null,
      allowanceGbMonth: allowance,
      remainingGbMonth: null,
      percentUsed: null,
      timePeriod,
      breakdown: [],
      checkedAt
    };
  }

  const usedGbMonth = quantities.reduce((total, value) => total + value, 0);
  const remainingGbMonth = allowance === null ? null : Math.max(0, allowance - usedGbMonth);
  const percentUsed = allowance > 0 ? (usedGbMonth / allowance) * 100 : null;
  const grouped = new Map();

  for (const item of items) {
    const sku = String(item.sku).toLowerCase();
    const current = grouped.get(sku) || { sku, usedGbMonth: 0 };
    current.usedGbMonth += numericValue(item.grossQuantity);
    grouped.set(sku, current);
  }

  return {
    status: 'available',
    usedGbMonth,
    allowanceGbMonth: allowance,
    remainingGbMonth,
    percentUsed,
    netAmountUsd: sumOptional(items, 'netAmount'),
    timePeriod,
    breakdown: [...grouped.values()],
    checkedAt
  };
}
