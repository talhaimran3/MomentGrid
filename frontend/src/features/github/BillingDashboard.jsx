const metrics = [
  ['codespaceStorage', 'Storage (GB-month)'],
  ['coreHours', 'Compute (core-hours)'],
  ['actionsComputeUsd', 'Actions compute (USD)'],
  ['actionsStorageGb', 'Actions storage (GB)']
];

export function formatUsage(value) {
  return value == null ? '—' : Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 });
}

const statuses = {
  available: 'Reported by GitHub',
  no_data: 'No storage line items reported',
  unsupported_unit: 'Unrecognized billing unit',
  incomplete: 'Incomplete billing response',
  denied: 'Permission or rate limit denied',
  unavailable: 'Billing API unavailable',
  error: 'Billing request failed'
};

function Meter({ percent, label }) {
  if (percent == null) return <p className="gh-muted">Allowance percentage unavailable.</p>;
  const tone = percent >= 95 ? 'danger' : percent >= 85 ? 'warning' : percent >= 70 ? 'watch' : 'safe';
  const value = Math.min(100, Math.max(0, percent));
  return <div className="gh-meter-wrap">
    <div className="gh-meter-label"><strong className={'gh-tone-' + tone}>{formatUsage(percent)}% used</strong><span>{percent >= 100 ? 'Allowance exhausted' : percent >= 95 ? 'Critical' : percent >= 85 ? 'High usage' : percent >= 70 ? 'Watch usage' : 'Within target'}</span></div>
    <div className="gh-storage-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><div className={'gh-storage-fill ' + tone} style={{ width: value + '%' }} /></div>
  </div>;
}

export function BillingSummary({ usage, busy, onRefresh, onOpen, compact = false }) {
  const storage = usage?.codespacesStorage;
  const compute = usage?.codespacesCompute;
  const available = storage?.status === 'available';
  const projected = usage?.trend?.projection;
  const period = storage?.timePeriod;
  return <section className="gh-panel gh-billing-summary">
    <div className="gh-panel-heading"><div><h2>Codespaces allowance</h2><p className="gh-muted">{usage?.billingAccount ? '@' + usage.billingAccount + ' · personal billing' : 'Personal billing'}{period?.year && period?.month ? ' · ' + period.year + '-' + String(period.month).padStart(2, '0') + ' UTC' : ''}</p></div>
      <div className="gh-actions"><button disabled={busy} onClick={onRefresh}>{busy ? 'Working…' : 'Refresh usage'}</button>{compact && <button onClick={onOpen}>Billing details</button>}</div></div>
    <div className="gh-billing-grid">
      <div className="gh-billing-card"><small>Storage used / target</small><strong>{formatUsage(storage?.usedGbMonth)} <span>/ {formatUsage(storage?.allowanceGbMonth)} GB-month</span></strong><Meter percent={storage?.percentUsed} label="Storage used" /></div>
      <div className="gh-billing-card"><small>Storage remaining</small><strong>{formatUsage(storage?.remainingGbMonth)} <span>GB-month</span></strong><small>{available ? 'Calculated from reported usage' : 'Awaiting verified usage'}</small></div>
      <div className="gh-billing-card"><small>Compute used / target</small><strong>{formatUsage(compute?.usedCoreHours)} <span>/ {formatUsage(compute?.allowanceCoreHours)} core-hours</span></strong><Meter percent={compute?.percentUsed} label="Compute used" /><small>{compute?.status === 'no_data' ? 'No compute line items reported' : compute?.status === 'unsupported_unit' ? 'Unrecognized compute unit or machine type' : 'Remaining: ' + formatUsage(compute?.remainingCoreHours) + ' core-hours'}</small></div>
      <div className="gh-billing-card"><small>Projected month-end storage</small><strong>{formatUsage(projected?.projectedGbMonth)} <span>GB-month</span></strong><small>{projected ? 'Estimate · last 3 complete days' : 'Needs 3 consecutive reported days'}</small></div>
    </div>
    <p className="gh-muted" role="status">{usage ? statuses[usage.billingStatus] || 'Billing status unavailable' : 'Refresh to load billing data.'}{storage?.checkedAt ? ' · Checked ' + new Date(storage.checkedAt).toLocaleString() : ''}</p>
    {compute?.percentUsed >= 70 && <p className="gh-alert">Compute is approaching or has exceeded your target. Stop unused Codespaces to reduce further compute usage.</p>}
    {storage?.unsupportedUnits?.length > 0 && <p className="gh-alert" role="alert">GitHub reported an unsupported storage unit: {storage.unsupportedUnits.join(', ')}. No usage balance was calculated.</p>}
    {usage?.billingError && <p className="gh-alert" role="alert">{usage.billingError}</p>}
    {available && storage.percentUsed >= 70 && <p className="gh-alert">Storage usage is approaching or has exceeded your target. Review unused Codespaces and prebuilds in GitHub.</p>}
    {projected && projected.projectedGbMonth >= storage?.allowanceGbMonth && <p className="gh-alert">At the recent rate, storage may exceed the monthly target.</p>}
    {compute?.netAmountUsd > 0 && <p className="gh-alert">GitHub reports ${formatUsage(compute.netAmountUsd)} in net compute charges. Review billing.</p>}
    {storage?.netAmountUsd > 0 && <p className="gh-alert">GitHub reports ${formatUsage(storage.netAmountUsd)} in net storage charges. Review billing.</p>}
    <p className="gh-muted">GB-month is accumulated storage over time, not free disk space. Targets are configurable, not automatic spending caps.</p>
    <div className="gh-actions"><a href="https://github.com/settings/billing" target="_blank" rel="noreferrer">GitHub billing ↗</a><a href="https://github.com/codespaces" target="_blank" rel="noreferrer">Manage Codespaces ↗</a></div>
  </section>;
}

export default function BillingDashboard({ usage, manual, setManual, plans, busy, onRefresh, onSave, accountId }) {
  const storage = usage?.codespacesStorage;
  const trend = usage?.trend;
  const days = trend?.days || [];
  const largest = Math.max(0.001, ...days.map(day => day.usedGbMonth ?? 0));
  function field(key, value) { setManual(current => ({ ...current, [key]: value })); }
  return <div className="gh-billing-page">
    <BillingSummary usage={usage} busy={busy} onRefresh={onRefresh} />
    <div className="gh-two-column">
      <section className="gh-panel"><h2>Storage breakdown</h2>
        {storage?.breakdown?.length ? storage.breakdown.map(item => <div key={item.sku} className="gh-row"><span className="gh-grow">{item.sku === 'codespaces_prebuild_storage' ? 'Prebuild storage' : 'Codespace storage'}</span><strong>{formatUsage(item.usedGbMonth)} GB-month</strong></div>) : <p className="gh-muted">No verified breakdown available.</p>}
        <p className="gh-muted">Reported net storage amount: {storage?.netAmountUsd == null ? 'Unavailable' : '$' + formatUsage(storage.netAmountUsd)}</p>
      </section>
      <section className="gh-panel"><h2>Authentication diagnostics</h2><div className="gh-row"><span className="gh-grow">GitHub user session</span><strong>Connected</strong></div><div className="gh-row"><span className="gh-grow">Billing read access</span><strong>{usage ? statuses[usage.billingStatus] || 'Unknown' : 'Not checked'}</strong></div><p>GitHub App account permission: <strong>Plan · Read-only</strong>. After enabling it in GitHub, approve the update and reconnect your GitHub session.</p><a href="https://github.com/settings/apps" target="_blank" rel="noreferrer">GitHub App settings ↗</a></section>
    </div>
    <section className="gh-panel"><div className="gh-panel-heading"><h2>Daily storage usage</h2><span className="gh-muted">GB-month per UTC day</span></div>
      {usage?.trendError && <p role="status" className="gh-alert">{usage.trendError}</p>}
      {trend?.status === 'available' ? <><div className="gh-trend" aria-label="Daily reported storage"><div className="gh-trend-bars">{days.map(day => <div className="gh-trend-day" key={day.date} title={day.date + ': ' + (day.usedGbMonth === null ? 'Unavailable' : formatUsage(day.usedGbMonth) + ' GB-month') + (day.partial ? ' (partial)' : '')}><div className="gh-trend-slot"><div className={day.usedGbMonth === null ? 'gh-trend-missing' : 'gh-trend-bar' + (day.partial ? ' partial' : '')} style={{ height: day.usedGbMonth === null ? '100%' : Math.max(2, day.usedGbMonth / largest * 100) + '%' }} /></div><small>{day.date.slice(-2)}</small></div>)}</div></div>
        <details><summary>Show exact daily values</summary>{days.map(day => <div className="gh-row" key={day.date}><span className="gh-grow">{day.date}{day.partial ? ' (partial)' : ''}</span><strong>{day.usedGbMonth === null ? 'Unavailable' : formatUsage(day.usedGbMonth)}</strong></div>)}</details>
        <p className="gh-muted">Unreported days are not zero. Projection uses the last three complete reported days and includes the current day conservatively; billing delays and changes in usage can affect it.</p></> : <p className="gh-muted">{trend?.status === 'unsupported_unit' ? 'The dated report uses an unrecognized storage unit.' : 'Daily usage is not available yet.'}</p>}
    </section>
    <section className="gh-panel"><h2>Manual figures & allowance targets</h2><p className="gh-muted">Manual entries are separate from live billing. {accountId ? 'Saved for the selected installation.' : 'Saved for your personal workspace.'} Free personal defaults: 15 GB-month and 120 core-hours.</p>
      <div className="gh-form"><label>Account plan<select disabled={busy} value={manual.plan || ''} onChange={e => field('plan', e.target.value)}><option value="">Unknown / select verified plan</option>{Object.entries(plans || {}).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select></label>
        <label>Storage target (GB-month)<input disabled={busy} type="number" min="0" step="any" placeholder={String(manual.plan === 'pro' ? 20 : 15)} value={manual.codespacesAllowanceGbMonth ?? ''} onChange={e => field('codespacesAllowanceGbMonth', e.target.value)} /></label>
        {metrics.map(([key, label]) => <label key={key}>{label} used (manual)<input disabled={busy} type="number" min="0" step="any" value={manual[key] ?? ''} onChange={e => field(key, e.target.value)} /></label>)}
        <label>Machine cores<input disabled={busy} type="number" min="1" value={manual.machineCores ?? ''} onChange={e => field('machineCores', e.target.value)} /></label><label>Current spending (USD)<input disabled={busy} type="number" min="0" step="any" value={manual.spendingUsd ?? ''} onChange={e => field('spendingUsd', e.target.value)} /></label><label>Billing reset date<input disabled={busy} type="date" value={manual.resetDate || ''} onChange={e => field('resetDate', e.target.value)} /></label></div>
      <button disabled={busy || !usage} onClick={onSave}>Save manual figures</button>
      <div className="gh-metrics">{metrics.map(([key, label]) => <div key={key}><small>{label} remaining (manual)</small><strong>{formatUsage(usage?.remaining?.[key])}</strong><small>{usage?.warnings?.includes(key) ? 'Approaching limit' : 'Based on saved entries'}</small></div>)}</div><p className="gh-muted">Estimated machine runtime: {formatUsage(usage?.machineHours)} hours · Reset: {usage?.manual?.resetDate || 'Unknown'} · Recorded: {usage?.manual?.recordedAt ? new Date(usage.manual.recordedAt).toLocaleString() : 'Never'}</p>
    </section>
    <section className="gh-panel"><h2>GitHub API rate limits</h2>{usage?.rateError && <p role="alert">{usage.rateError}</p>}{usage?.rate ? Object.entries(usage.rate).map(([key, value]) => <div className="gh-row" key={key}><strong>{key}</strong><span className="gh-grow">{formatUsage(value.remaining)} / {formatUsage(value.limit)} remaining · Reset {value.reset ? new Date(value.reset * 1000).toLocaleString() : 'Unavailable'}</span>{value.limit > 0 && value.remaining / value.limit < 0.15 && <strong className="gh-warning">Low allowance</strong>}</div>) : <p className="gh-muted">Rate limits not available.</p>}</section>
  </div>;
}
