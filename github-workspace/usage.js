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

// GitHub's live billing response uses "gigabyte-months"; this is the same unit as GB-month.
function isStorageMonthUnit(value) {
  const unit = String(value || '').toLowerCase().replace(/[^a-z]/g, '');
  return ['gbmonth', 'gbmonths', 'gigabytemonth', 'gigabytemonths'].includes(unit);
}

function numericValue(value) {
  if (!['number', 'string'].includes(typeof value) || String(value).trim() === '') return null;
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
  const timePeriod = { ...(requestedPeriod || {}), ...(report.timePeriod || {}) };
  if (requestedPeriod && ['year', 'month'].some(key =>
    report.timePeriod?.[key] != null && report.timePeriod[key] !== requestedPeriod[key])) {
    throw new Error('GitHub returned a different billing period.');
  }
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
    .filter(unit => !isStorageMonthUnit(unit)))];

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

// Only documented machine SKUs and explicit hour units can be converted to core-hours.
export function codespacesComputeUsage(report, allowanceCoreHours = 120) {
  const items = report?.usageItems?.filter(item => String(item.product).toLowerCase() === 'codespaces' &&
    String(item.sku).toLowerCase().startsWith('codespaces_compute_')) || [];
  const machines = { codespaces_compute_d2: 2, codespaces_compute_d4: 4, codespaces_compute_d8: 8, codespaces_compute_d16: 16, codespaces_compute_d32: 32 };
  if (!items.length) return { status: 'no_data', allowanceCoreHours };
  let usedCoreHours = 0;
  for (const item of items) {
    const cores = machines[String(item.sku).toLowerCase()];
    const quantity = numericValue(item.grossQuantity);
    if (!cores || quantity === null || !['hour', 'hours'].includes(String(item.unitType).toLowerCase())) {
      return { status: 'unsupported_unit', allowanceCoreHours };
    }
    usedCoreHours += quantity * cores;
  }
  return {
    status: 'available', usedCoreHours, allowanceCoreHours, netAmountUsd: sumOptional(items, 'netAmount'),
    remainingCoreHours: Math.max(0, allowanceCoreHours - usedCoreHours),
    percentUsed: allowanceCoreHours > 0 ? usedCoreHours / allowanceCoreHours * 100 : null
  };
}

// The dated report uses quantity, not grossQuantity. Missing days stay unknown.
export function codespacesDailyTrend(report, monthly, now = new Date()) {
  if (!Array.isArray(report?.usageItems)) throw new Error('Unexpected dated billing report.');
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const today = now.getUTCDate();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const prefix = year + '-' + String(month).padStart(2, '0') + '-';
  const rows = new Map();
  const aliases = { 'codespaces storage': 'codespaces_storage', 'codespaces prebuild storage': 'codespaces_prebuild_storage' };
  for (const item of report.usageItems) {
    const name = String(item.sku || '').toLowerCase();
    if (String(item.product).toLowerCase() !== 'codespaces' || !CODESPACES_STORAGE_SKUS.has(aliases[name] || name)) continue;
    const date = String(item.date || '');
    const day = Number(date.slice(-2));
    if (date !== prefix + String(day).padStart(2, '0') || day < 1 || day > today) {
      return { status: 'incomplete', days: [], projection: null };
    }
    const value = numericValue(item.quantity);
    if (value === null || !isStorageMonthUnit(item.unitType)) {
      return { status: 'unsupported_unit', days: [], projection: null };
    }
    rows.set(date, (rows.get(date) || 0) + value);
  }
  const days = Array.from({ length: today }, (_, i) => {
    const date = prefix + String(i + 1).padStart(2, '0');
    return { date, usedGbMonth: rows.get(date) ?? null, partial: i + 1 === today };
  });
  // Use three consecutive completed days, never extrapolate from missing days or today's partial usage.
  const recent = days.slice(0, -1).slice(-3);
  let projection = null;
  if (monthly?.status === 'available' && recent.length === 3 && recent.every(day => day.usedGbMonth !== null)) {
    const dailyRate = recent.reduce((sum, day) => sum + day.usedGbMonth, 0) / 3;
    // Include a conservative full day for the current, potentially partial billing day.
    const projectedGbMonth = monthly.usedGbMonth + dailyRate * (daysInMonth - today + 1);
    projection = { dailyRate, projectedGbMonth, sampleDays: 3 };
  }
  return { status: rows.size ? 'available' : 'no_data', days, projection };
}
