'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Property, Unit, Tenant, Payment, Settings, Tab, PaymentMethod,
} from '@/lib/types';
import {
  getProperties, setProperties as saveProperties,
  getUnits, setUnits as saveUnits,
  getTenants, setTenants as saveTenants,
  getPayments, setPayments as savePayments,
  getSettings, setSettings as saveSettings,
  generateId, DEFAULT_SETTINGS,
} from '@/lib/storage';
import {
  getLeaseStatus, getLeaseStatusLabel, getLeaseStatusColor,
  getDaysUntilExpiration, formatCurrency, formatDate, getMonthName,
  getPropertyAddress, getUnitLabel, getOccupancyRate, getTotalMonthlyIncome,
  getTotalPaidForPeriod, getBalance, isPaymentLate, getRentDueForMonth,
} from '@/lib/helpers';

// ─── Ohio Compliance Data ───
const OHIO_NOTES = [
  { title: 'Security Deposits', code: 'ORC 5321.16', text: 'No statutory maximum, but common practice is 1 month\'s rent. Must be returned within 30 days of lease termination with itemized deductions.' },
  { title: 'Non-Payment Notice', code: 'ORC 1923.04', text: '3-day notice to pay or vacate required before filing eviction for non-payment of rent.' },
  { title: 'Month-to-Month Termination', code: 'ORC 5321.17', text: '30-day written notice required to terminate a month-to-month tenancy.' },
  { title: 'Landlord Obligations', code: 'ORC 5321.04', text: 'Landlord must maintain premises in fit and habitable condition, keep common areas safe, and comply with all building codes.' },
  { title: 'Late Fees', code: 'Ohio Common Law', text: 'No statutory limit on late fees, but they must be specified in the lease and be reasonable. Courts may void excessive fees.' },
];

// ─── Tab Button ───
function TabButton({ label, active, onClick, icon }: { label: string; active: boolean; onClick: () => void; icon: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all ${
        active
          ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
          : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
      }`}
    >
      <span>{icon}</span>
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

// ─── Tooltip ───
function OhioTooltip({ note }: { note: typeof OHIO_NOTES[number] }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block">
      <button
        onClick={() => setOpen(!open)}
        className="text-emerald-400 hover:text-emerald-300 text-xs ml-1 underline cursor-pointer"
        title="Ohio compliance note"
      >
        {note.code}
      </button>
      {open && (
        <div className="absolute z-50 bottom-full left-0 mb-2 w-72 bg-gray-800 border border-gray-700 rounded-lg p-3 shadow-xl text-xs text-gray-300">
          <div className="font-semibold text-emerald-400 mb-1">{note.title} — {note.code}</div>
          <p>{note.text}</p>
          <button onClick={() => setOpen(false)} className="mt-2 text-gray-500 hover:text-gray-300">Close</button>
        </div>
      )}
    </span>
  );
}

// ─── Card ───
function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">{label}</div>
      <div className={`text-2xl font-bold ${color || 'text-white'}`}>{value}</div>
      {sub && <div className="text-xs text-gray-500 mt-1">{sub}</div>}
    </div>
  );
}

// ─── Main App ───
export default function RentRollApp() {
  const [properties, setPropertiesState] = useState<Property[]>([]);
  const [units, setUnitsState] = useState<Unit[]>([]);
  const [tenants, setTenantsState] = useState<Tenant[]>([]);
  const [payments, setPaymentsState] = useState<Payment[]>([]);
  const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setPropertiesState(getProperties());
    setUnitsState(getUnits());
    setTenantsState(getTenants());
    setPaymentsState(getPayments());
    setSettingsState(getSettings());
    setLoaded(true);
  }, []);

  const updateProperties = useCallback((p: Property[]) => { setPropertiesState(p); saveProperties(p); }, []);
  const updateUnits = useCallback((u: Unit[]) => { setUnitsState(u); saveUnits(u); }, []);
  const updateTenants = useCallback((t: Tenant[]) => { setTenantsState(t); saveTenants(t); }, []);
  const updatePayments = useCallback((p: Payment[]) => { setPaymentsState(p); savePayments(p); }, []);
  const updateSettings = useCallback((s: Settings) => { setSettingsState(s); saveSettings(s); }, []);

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const activeTenants = useMemo(() => tenants.filter((t) => t.isActive), [tenants]);

  if (!loaded) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800 sticky top-0 z-40 no-print">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <span className="text-emerald-400">RentRoll</span>
              </h1>
              <p className="text-xs text-gray-500">Free Property Management for Ohio Landlords</p>
            </div>
            <SettingsButton settings={settings} onSave={updateSettings} />
          </div>
          <nav className="flex gap-1 overflow-x-auto pb-1">
            <TabButton label="Dashboard" icon="📊" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
            <TabButton label="Properties" icon="🏠" active={activeTab === 'properties'} onClick={() => setActiveTab('properties')} />
            <TabButton label="Tenants" icon="👤" active={activeTab === 'tenants'} onClick={() => setActiveTab('tenants')} />
            <TabButton label="Payments" icon="💵" active={activeTab === 'payments'} onClick={() => setActiveTab('payments')} />
            <TabButton label="Reports" icon="📋" active={activeTab === 'reports'} onClick={() => setActiveTab('reports')} />
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'dashboard' && (
          <DashboardTab
            properties={properties} units={units} tenants={tenants}
            payments={payments} settings={settings}
            currentMonth={currentMonth} currentYear={currentYear}
            activeTenants={activeTenants}
          />
        )}
        {activeTab === 'properties' && (
          <PropertiesTab
            properties={properties} units={units} tenants={tenants}
            onUpdateProperties={updateProperties} onUpdateUnits={updateUnits}
          />
        )}
        {activeTab === 'tenants' && (
          <TenantsTab
            properties={properties} units={units} tenants={tenants}
            onUpdateTenants={updateTenants} onUpdateUnits={updateUnits}
          />
        )}
        {activeTab === 'payments' && (
          <PaymentsTab
            properties={properties} units={units} tenants={tenants}
            payments={payments} settings={settings}
            onUpdatePayments={updatePayments}
            currentMonth={currentMonth} currentYear={currentYear}
          />
        )}
        {activeTab === 'reports' && (
          <ReportsTab
            properties={properties} units={units} tenants={tenants}
            payments={payments} settings={settings}
            currentMonth={currentMonth} currentYear={currentYear}
          />
        )}
      </main>
    </div>
  );
}

// ─── Settings Button ───
function SettingsButton({ settings, onSave }: { settings: Settings; onSave: (s: Settings) => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(settings);

  useEffect(() => { setForm(settings); }, [settings]);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md">
        <h2 className="text-lg font-bold text-white mb-4">Settings</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Company / Landlord Name</label>
            <input type="text" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              Grace Period (days) <OhioTooltip note={OHIO_NOTES[4]} />
            </label>
            <input type="number" value={form.gracePeriodDays} onChange={(e) => setForm({ ...form, gracePeriodDays: parseInt(e.target.value) || 0 })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              Late Fee Amount ($) <OhioTooltip note={OHIO_NOTES[4]} />
            </label>
            <input type="number" value={form.lateFeeAmount} onChange={(e) => setForm({ ...form, lateFeeAmount: parseInt(e.target.value) || 0 })}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={() => { onSave(form); setOpen(false); }}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-sm font-medium transition">Save</button>
          <button onClick={() => setOpen(false)}
            className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 py-2 rounded-lg text-sm font-medium transition">Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ─── DASHBOARD TAB ───
function DashboardTab({ properties, units, tenants, payments, settings, currentMonth, currentYear, activeTenants }: {
  properties: Property[]; units: Unit[]; tenants: Tenant[]; payments: Payment[];
  settings: Settings; currentMonth: number; currentYear: number; activeTenants: Tenant[];
}) {
  const totalMonthlyIncome = getTotalMonthlyIncome(units);
  const occupancyRate = getOccupancyRate(units, tenants);

  const totalDueThisMonth = activeTenants.reduce((sum, t) => sum + getRentDueForMonth(t, currentMonth, currentYear), 0);
  const totalCollectedThisMonth = activeTenants.reduce(
    (sum, t) => sum + getTotalPaidForPeriod(payments, t.id, currentMonth, currentYear), 0
  );

  const delinquents = activeTenants.filter((t) => isPaymentLate(t, payments, currentMonth, currentYear, settings));

  const expiringLeases = activeTenants
    .map((t) => ({ tenant: t, days: getDaysUntilExpiration(t), status: getLeaseStatus(t) }))
    .filter((x) => x.status === 'expiring-soon' || x.status === 'month-to-month')
    .sort((a, b) => a.days - b.days);

  const vacantUnits = units.filter((u) => {
    const hasTenant = activeTenants.some((t) => t.unitId === u.id);
    return !hasTenant;
  });

  return (
    <div className="space-y-6 animate-in">
      <h2 className="text-lg font-bold text-white">Dashboard — {getMonthName(currentMonth)} {currentYear}</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Portfolio Income" value={formatCurrency(totalMonthlyIncome)} sub={`${units.length} total units`} color="text-emerald-400" />
        <StatCard label="Occupancy Rate" value={`${occupancyRate.toFixed(0)}%`} sub={`${units.length - vacantUnits.length} / ${units.length} occupied`} color={occupancyRate >= 90 ? 'text-emerald-400' : 'text-yellow-400'} />
        <StatCard label="Collected" value={formatCurrency(totalCollectedThisMonth)} sub={`of ${formatCurrency(totalDueThisMonth)} due`} color={totalCollectedThisMonth >= totalDueThisMonth ? 'text-emerald-400' : 'text-yellow-400'} />
        <StatCard label="Delinquent" value={`${delinquents.length}`} sub={delinquents.length === 0 ? 'All current' : 'tenants late'} color={delinquents.length === 0 ? 'text-emerald-400' : 'text-red-400'} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Delinquent Tenants */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            Late Payments <OhioTooltip note={OHIO_NOTES[1]} />
          </h3>
          {delinquents.length === 0 ? (
            <p className="text-sm text-gray-500">No delinquent tenants this month.</p>
          ) : (
            <div className="space-y-2">
              {delinquents.map((t) => {
                const bal = getBalance(t, payments, currentMonth, currentYear);
                const unit = units.find((u) => u.id === t.unitId);
                const prop = properties.find((p) => p.id === t.propertyId);
                return (
                  <div key={t.id} className="flex justify-between items-center bg-gray-800/50 rounded-lg px-3 py-2">
                    <div>
                      <div className="text-sm text-white">{t.firstName} {t.lastName}</div>
                      <div className="text-xs text-gray-500">{prop ? prop.address : ''} {unit ? `Unit ${unit.unitLabel}` : ''}</div>
                    </div>
                    <div className="text-sm font-medium text-red-400">{formatCurrency(bal)} due</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Lease Expirations */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            Lease Expirations <OhioTooltip note={OHIO_NOTES[2]} />
          </h3>
          {expiringLeases.length === 0 ? (
            <p className="text-sm text-gray-500">No upcoming lease expirations.</p>
          ) : (
            <div className="space-y-2">
              {expiringLeases.map(({ tenant, days, status }) => (
                <div key={tenant.id} className="flex justify-between items-center bg-gray-800/50 rounded-lg px-3 py-2">
                  <div>
                    <div className="text-sm text-white">{tenant.firstName} {tenant.lastName}</div>
                    <div className="text-xs text-gray-500">Lease ends {formatDate(tenant.leaseEnd)}</div>
                  </div>
                  <div className={`text-xs font-medium ${getLeaseStatusColor(status)}`}>
                    {days > 0 ? `${days} days` : getLeaseStatusLabel(status)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Vacancies */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 md:col-span-2">
          <h3 className="text-sm font-semibold text-white mb-3">Vacancies ({vacantUnits.length})</h3>
          {vacantUnits.length === 0 ? (
            <p className="text-sm text-gray-500">All units occupied.</p>
          ) : (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
              {vacantUnits.map((u) => {
                const prop = properties.find((p) => p.id === u.propertyId);
                return (
                  <div key={u.id} className="bg-gray-800/50 rounded-lg px-3 py-2">
                    <div className="text-sm text-white">{prop ? prop.address : 'Unknown'} — Unit {u.unitLabel}</div>
                    <div className="text-xs text-gray-500">{u.bedrooms} BR | {formatCurrency(u.monthlyRent)}/mo</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Ohio Compliance Notes */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white mb-3">Ohio Compliance Quick Reference</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {OHIO_NOTES.map((note) => (
            <div key={note.code} className="bg-gray-800/50 rounded-lg p-3">
              <div className="text-xs font-semibold text-emerald-400 mb-1">{note.title} — {note.code}</div>
              <p className="text-xs text-gray-400 leading-relaxed">{note.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── PROPERTIES TAB ───
function PropertiesTab({ properties, units, tenants, onUpdateProperties, onUpdateUnits }: {
  properties: Property[]; units: Unit[]; tenants: Tenant[];
  onUpdateProperties: (p: Property[]) => void; onUpdateUnits: (u: Unit[]) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [showUnitForm, setShowUnitForm] = useState<string | null>(null);
  const emptyProperty: Omit<Property, 'id' | 'createdAt'> = {
    address: '', city: '', state: 'OH', zip: '', type: 'single-family',
    purchaseDate: '', mortgageAmount: 0, notes: '',
  };
  const [form, setForm] = useState(emptyProperty);

  const emptyUnit: Omit<Unit, 'id' | 'propertyId' | 'isOccupied'> = {
    unitLabel: '', bedrooms: 1, bathrooms: 1, sqft: 0, monthlyRent: 0,
  };
  const [unitForm, setUnitForm] = useState(emptyUnit);

  function handleSaveProperty() {
    if (!form.address || !form.city || !form.zip) return;
    if (editId) {
      const updated = properties.map((p) => p.id === editId ? { ...p, ...form } : p);
      onUpdateProperties(updated);
    } else {
      const newProp: Property = { ...form, id: generateId(), createdAt: new Date().toISOString() };
      onUpdateProperties([...properties, newProp]);
    }
    setForm(emptyProperty);
    setShowForm(false);
    setEditId(null);
  }

  function handleDeleteProperty(id: string) {
    if (!confirm('Delete this property and all its units?')) return;
    const propUnits = units.filter((u) => u.propertyId === id);
    const unitIds = propUnits.map((u) => u.id);
    const hasActiveTenants = tenants.some((t) => unitIds.includes(t.unitId) && t.isActive);
    if (hasActiveTenants) { alert('Cannot delete property with active tenants.'); return; }
    onUpdateProperties(properties.filter((p) => p.id !== id));
    onUpdateUnits(units.filter((u) => u.propertyId !== id));
  }

  function handleEditProperty(p: Property) {
    setForm({ address: p.address, city: p.city, state: p.state, zip: p.zip, type: p.type, purchaseDate: p.purchaseDate, mortgageAmount: p.mortgageAmount, notes: p.notes });
    setEditId(p.id);
    setShowForm(true);
  }

  function handleSaveUnit(propertyId: string) {
    if (!unitForm.unitLabel) return;
    const newUnit: Unit = { ...unitForm, id: generateId(), propertyId, isOccupied: false };
    onUpdateUnits([...units, newUnit]);
    setUnitForm(emptyUnit);
    setShowUnitForm(null);
  }

  function handleDeleteUnit(unitId: string) {
    const hasActiveTenant = tenants.some((t) => t.unitId === unitId && t.isActive);
    if (hasActiveTenant) { alert('Cannot delete a unit with an active tenant.'); return; }
    if (!confirm('Delete this unit?')) return;
    onUpdateUnits(units.filter((u) => u.id !== unitId));
  }

  return (
    <div className="space-y-6 animate-in">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Properties ({properties.length})</h2>
        <button onClick={() => { setForm(emptyProperty); setEditId(null); setShowForm(true); }}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
          + Add Property
        </button>
      </div>

      {/* Property Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-white mb-4">{editId ? 'Edit Property' : 'Add Property'}</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Street Address *</label>
                <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" placeholder="123 Main St" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">City *</label>
                  <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" placeholder="Columbus" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">State</label>
                  <input type="text" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">ZIP *</label>
                  <input type="text" value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" placeholder="43215" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Property Type</label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Property['type'] })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm">
                    <option value="single-family">Single Family</option>
                    <option value="duplex">Duplex</option>
                    <option value="triplex">Triplex</option>
                    <option value="fourplex">Fourplex</option>
                    <option value="apartment">Apartment</option>
                    <option value="condo">Condo</option>
                    <option value="townhouse">Townhouse</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Purchase Date</label>
                  <input type="date" value={form.purchaseDate} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Monthly Mortgage ($)</label>
                <input type="number" value={form.mortgageAmount || ''} onChange={(e) => setForm({ ...form, mortgageAmount: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" placeholder="0" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm h-20 resize-none" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={handleSaveProperty}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-sm font-medium transition">
                {editId ? 'Update' : 'Add Property'}
              </button>
              <button onClick={() => { setShowForm(false); setEditId(null); }}
                className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 py-2 rounded-lg text-sm font-medium transition">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Property List */}
      {properties.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
          <p className="text-gray-500 mb-2">No properties yet.</p>
          <p className="text-gray-600 text-sm">Add your first rental property to get started.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {properties.map((p) => {
            const propUnits = units.filter((u) => u.propertyId === p.id);
            const propTenants = tenants.filter((t) => t.propertyId === p.id && t.isActive);
            return (
              <div key={p.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-white font-semibold">{p.address}</h3>
                    <p className="text-sm text-gray-500">{p.city}, {p.state} {p.zip} — {p.type.replace('-', ' ')}</p>
                    {p.mortgageAmount > 0 && <p className="text-xs text-gray-600 mt-1">Mortgage: {formatCurrency(p.mortgageAmount)}/mo</p>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEditProperty(p)} className="text-gray-400 hover:text-white text-sm">Edit</button>
                    <button onClick={() => handleDeleteProperty(p.id)} className="text-red-400 hover:text-red-300 text-sm">Delete</button>
                  </div>
                </div>

                {/* Units */}
                <div className="mt-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-gray-500 uppercase tracking-wider">Units ({propUnits.length})</span>
                    <button onClick={() => { setUnitForm(emptyUnit); setShowUnitForm(p.id); }}
                      className="text-emerald-400 hover:text-emerald-300 text-xs font-medium">+ Add Unit</button>
                  </div>

                  {showUnitForm === p.id && (
                    <div className="bg-gray-800/50 rounded-lg p-3 mb-3 space-y-2">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <input type="text" placeholder="Unit label (e.g. A, 101)" value={unitForm.unitLabel}
                          onChange={(e) => setUnitForm({ ...unitForm, unitLabel: e.target.value })}
                          className="bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-white text-sm" />
                        <input type="number" placeholder="Bedrooms" value={unitForm.bedrooms || ''}
                          onChange={(e) => setUnitForm({ ...unitForm, bedrooms: parseInt(e.target.value) || 0 })}
                          className="bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-white text-sm" />
                        <input type="number" placeholder="Bathrooms" value={unitForm.bathrooms || ''}
                          onChange={(e) => setUnitForm({ ...unitForm, bathrooms: parseFloat(e.target.value) || 0 })}
                          className="bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-white text-sm" />
                        <input type="number" placeholder="Rent/mo" value={unitForm.monthlyRent || ''}
                          onChange={(e) => setUnitForm({ ...unitForm, monthlyRent: parseFloat(e.target.value) || 0 })}
                          className="bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-white text-sm" />
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handleSaveUnit(p.id)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded text-sm transition">Save Unit</button>
                        <button onClick={() => setShowUnitForm(null)}
                          className="text-gray-400 hover:text-white px-3 py-1 text-sm">Cancel</button>
                      </div>
                    </div>
                  )}

                  {propUnits.length === 0 ? (
                    <p className="text-sm text-gray-600">No units added yet.</p>
                  ) : (
                    <div className="space-y-1">
                      {propUnits.map((u) => {
                        const tenant = propTenants.find((t) => t.unitId === u.id);
                        return (
                          <div key={u.id} className="flex items-center justify-between bg-gray-800/30 rounded-lg px-3 py-2">
                            <div className="flex items-center gap-3">
                              <span className="text-sm text-white font-medium">Unit {u.unitLabel}</span>
                              <span className="text-xs text-gray-500">{u.bedrooms}BR/{u.bathrooms}BA</span>
                              <span className="text-xs text-gray-500">{formatCurrency(u.monthlyRent)}/mo</span>
                            </div>
                            <div className="flex items-center gap-3">
                              {tenant ? (
                                <span className="text-xs text-emerald-400">{tenant.firstName} {tenant.lastName}</span>
                              ) : (
                                <span className="text-xs text-yellow-400">Vacant</span>
                              )}
                              <button onClick={() => handleDeleteUnit(u.id)} className="text-red-400 hover:text-red-300 text-xs">Remove</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── TENANTS TAB ───
function TenantsTab({ properties, units, tenants, onUpdateTenants, onUpdateUnits }: {
  properties: Property[]; units: Unit[]; tenants: Tenant[];
  onUpdateTenants: (t: Tenant[]) => void; onUpdateUnits: (u: Unit[]) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const emptyTenant: Omit<Tenant, 'id' | 'createdAt'> = {
    unitId: '', propertyId: '', firstName: '', lastName: '', phone: '', email: '',
    leaseStart: '', leaseEnd: '', monthlyRent: 0, securityDeposit: 0, isActive: true, notes: '',
  };
  const [form, setForm] = useState(emptyTenant);

  const availableUnits = units.filter((u) => {
    const hasTenant = tenants.some((t) => t.unitId === u.id && t.isActive);
    return !hasTenant || (editId && tenants.find((t) => t.id === editId)?.unitId === u.id);
  });

  function handleSelectUnit(unitId: string) {
    const unit = units.find((u) => u.id === unitId);
    if (unit) {
      setForm({ ...form, unitId, propertyId: unit.propertyId, monthlyRent: unit.monthlyRent, securityDeposit: unit.monthlyRent });
    }
  }

  function handleSave() {
    if (!form.firstName || !form.lastName || !form.unitId || !form.leaseStart || !form.leaseEnd) return;
    if (editId) {
      const updated = tenants.map((t) => t.id === editId ? { ...t, ...form } : t);
      onUpdateTenants(updated);
    } else {
      const newTenant: Tenant = { ...form, id: generateId(), createdAt: new Date().toISOString() };
      onUpdateTenants([...tenants, newTenant]);
    }
    // Update unit occupancy
    const newUnits = units.map((u) => {
      const hasTenant = [...tenants.filter((t) => t.id !== editId), ...(editId ? [] : [])].some(
        (t) => t.unitId === u.id && t.isActive
      ) || u.id === form.unitId;
      return { ...u, isOccupied: hasTenant };
    });
    onUpdateUnits(newUnits);
    setForm(emptyTenant);
    setShowForm(false);
    setEditId(null);
  }

  function handleEdit(t: Tenant) {
    setForm({
      unitId: t.unitId, propertyId: t.propertyId, firstName: t.firstName, lastName: t.lastName,
      phone: t.phone, email: t.email, leaseStart: t.leaseStart, leaseEnd: t.leaseEnd,
      monthlyRent: t.monthlyRent, securityDeposit: t.securityDeposit, isActive: t.isActive, notes: t.notes,
    });
    setEditId(t.id);
    setShowForm(true);
  }

  function handleDeactivate(id: string) {
    if (!confirm('Mark this tenant as inactive? This will make the unit vacant.')) return;
    const updated = tenants.map((t) => t.id === id ? { ...t, isActive: false } : t);
    onUpdateTenants(updated);
    const tenant = tenants.find((t) => t.id === id);
    if (tenant) {
      const newUnits = units.map((u) => u.id === tenant.unitId ? { ...u, isOccupied: false } : u);
      onUpdateUnits(newUnits);
    }
  }

  function handleDelete(id: string) {
    if (!confirm('Permanently delete this tenant record?')) return;
    const tenant = tenants.find((t) => t.id === id);
    onUpdateTenants(tenants.filter((t) => t.id !== id));
    if (tenant) {
      const stillHasTenant = tenants.some((t) => t.id !== id && t.unitId === tenant.unitId && t.isActive);
      if (!stillHasTenant) {
        onUpdateUnits(units.map((u) => u.id === tenant.unitId ? { ...u, isOccupied: false } : u));
      }
    }
  }

  const filtered = tenants.filter((t) => {
    if (filter === 'active') return t.isActive;
    if (filter === 'inactive') return !t.isActive;
    return true;
  });

  return (
    <div className="space-y-6 animate-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-lg font-bold text-white">Tenants ({tenants.filter((t) => t.isActive).length} active)</h2>
        <div className="flex items-center gap-3">
          <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm">
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button onClick={() => { setForm(emptyTenant); setEditId(null); setShowForm(true); }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
            disabled={units.length === 0}>
            + Add Tenant
          </button>
        </div>
      </div>

      {units.length === 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 text-center">
          <p className="text-gray-500">Add properties and units first before adding tenants.</p>
        </div>
      )}

      {/* Tenant Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-white mb-4">{editId ? 'Edit Tenant' : 'Add Tenant'}</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Assign to Unit *</label>
                <select value={form.unitId} onChange={(e) => handleSelectUnit(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm">
                  <option value="">Select a unit...</option>
                  {availableUnits.map((u) => {
                    const prop = properties.find((p) => p.id === u.propertyId);
                    return <option key={u.id} value={u.id}>{prop?.address} — Unit {u.unitLabel} ({formatCurrency(u.monthlyRent)}/mo)</option>;
                  })}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">First Name *</label>
                  <input type="text" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Last Name *</label>
                  <input type="text" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Phone</label>
                  <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Email</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Lease Start *</label>
                  <input type="date" value={form.leaseStart} onChange={(e) => setForm({ ...form, leaseStart: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Lease End *</label>
                  <input type="date" value={form.leaseEnd} onChange={(e) => setForm({ ...form, leaseEnd: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Monthly Rent ($)</label>
                  <input type="number" value={form.monthlyRent || ''} onChange={(e) => setForm({ ...form, monthlyRent: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">
                    Security Deposit ($) <OhioTooltip note={OHIO_NOTES[0]} />
                  </label>
                  <input type="number" value={form.securityDeposit || ''} onChange={(e) => setForm({ ...form, securityDeposit: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="rounded bg-gray-800 border-gray-600" id="isActive" />
                <label htmlFor="isActive" className="text-sm text-gray-400">Active tenant</label>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm h-16 resize-none" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={handleSave}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-sm font-medium transition">
                {editId ? 'Update' : 'Add Tenant'}
              </button>
              <button onClick={() => { setShowForm(false); setEditId(null); }}
                className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 py-2 rounded-lg text-sm font-medium transition">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Tenant List */}
      {filtered.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
          <p className="text-gray-500">{filter === 'all' ? 'No tenants yet.' : `No ${filter} tenants.`}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const unit = units.find((u) => u.id === t.unitId);
            const prop = properties.find((p) => p.id === t.propertyId);
            const status = getLeaseStatus(t);
            const days = getDaysUntilExpiration(t);
            return (
              <div key={t.id} className={`bg-gray-900 border rounded-xl p-4 ${t.isActive ? 'border-gray-800' : 'border-gray-800/50 opacity-60'}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-white font-semibold">{t.firstName} {t.lastName}</h3>
                    <p className="text-sm text-gray-500">{prop?.address} — Unit {unit?.unitLabel}</p>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <span className="text-xs text-gray-500">{formatCurrency(t.monthlyRent)}/mo</span>
                      <span className={`text-xs font-medium ${getLeaseStatusColor(status)}`}>
                        {getLeaseStatusLabel(status)}
                        {status === 'expiring-soon' && ` (${days}d)`}
                      </span>
                      <span className="text-xs text-gray-600">{formatDate(t.leaseStart)} — {formatDate(t.leaseEnd)}</span>
                    </div>
                    {(t.phone || t.email) && (
                      <div className="flex items-center gap-3 mt-1">
                        {t.phone && <span className="text-xs text-gray-500">{t.phone}</span>}
                        {t.email && <span className="text-xs text-gray-500">{t.email}</span>}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(t)} className="text-gray-400 hover:text-white text-sm">Edit</button>
                    {t.isActive && (
                      <button onClick={() => handleDeactivate(t.id)} className="text-yellow-400 hover:text-yellow-300 text-sm">Deactivate</button>
                    )}
                    {!t.isActive && (
                      <button onClick={() => handleDelete(t.id)} className="text-red-400 hover:text-red-300 text-sm">Delete</button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── PAYMENTS TAB ───
function PaymentsTab({ properties, units, tenants, payments, settings, onUpdatePayments, currentMonth, currentYear }: {
  properties: Property[]; units: Unit[]; tenants: Tenant[]; payments: Payment[];
  settings: Settings; onUpdatePayments: (p: Payment[]) => void;
  currentMonth: number; currentYear: number;
}) {
  const [viewMonth, setViewMonth] = useState(currentMonth);
  const [viewYear, setViewYear] = useState(currentYear);
  const [showForm, setShowForm] = useState(false);
  const [selectedTenantId, setSelectedTenantId] = useState('');

  const emptyPayment: Omit<Payment, 'id' | 'createdAt' | 'unitId' | 'propertyId'> = {
    tenantId: '', amount: 0, date: new Date().toISOString().split('T')[0],
    method: 'check', periodMonth: viewMonth, periodYear: viewYear, notes: '',
  };
  const [form, setForm] = useState(emptyPayment);

  const activeTenants = tenants.filter((t) => t.isActive);

  function openPaymentForm(tenantId: string) {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;
    const bal = getBalance(tenant, payments, viewMonth, viewYear);
    setForm({ ...emptyPayment, tenantId, amount: Math.max(0, bal), periodMonth: viewMonth, periodYear: viewYear });
    setSelectedTenantId(tenantId);
    setShowForm(true);
  }

  function handleSavePayment() {
    if (!form.tenantId || form.amount <= 0) return;
    const tenant = tenants.find((t) => t.id === form.tenantId);
    if (!tenant) return;
    const newPayment: Payment = {
      ...form,
      id: generateId(),
      unitId: tenant.unitId,
      propertyId: tenant.propertyId,
      createdAt: new Date().toISOString(),
    };
    onUpdatePayments([...payments, newPayment]);
    setShowForm(false);
    setSelectedTenantId('');
  }

  function handleDeletePayment(paymentId: string) {
    if (!confirm('Delete this payment?')) return;
    onUpdatePayments(payments.filter((p) => p.id !== paymentId));
  }

  function changeMonth(delta: number) {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m > 11) { m = 0; y++; }
    if (m < 0) { m = 11; y--; }
    setViewMonth(m);
    setViewYear(y);
  }

  return (
    <div className="space-y-6 animate-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-lg font-bold text-white">Rent Roll</h2>
        <div className="flex items-center gap-2">
          <button onClick={() => changeMonth(-1)} className="text-gray-400 hover:text-white px-2 py-1 rounded hover:bg-gray-800 transition">&larr;</button>
          <span className="text-white font-medium min-w-[140px] text-center">{getMonthName(viewMonth)} {viewYear}</span>
          <button onClick={() => changeMonth(1)} className="text-gray-400 hover:text-white px-2 py-1 rounded hover:bg-gray-800 transition">&rarr;</button>
        </div>
      </div>

      {/* Payment Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-bold text-white mb-4">Record Payment</h3>
            {(() => {
              const tenant = tenants.find((t) => t.id === selectedTenantId);
              return tenant ? (
                <p className="text-sm text-gray-400 mb-4">{tenant.firstName} {tenant.lastName} — {getMonthName(viewMonth)} {viewYear}</p>
              ) : null;
            })()}
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Amount ($)</label>
                <input type="number" value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Date</label>
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Method</label>
                <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm">
                  <option value="cash">Cash</option>
                  <option value="check">Check</option>
                  <option value="venmo">Venmo</option>
                  <option value="zelle">Zelle</option>
                  <option value="online">Online Portal</option>
                  <option value="money-order">Money Order</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Notes</label>
                <input type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm" placeholder="Check #, receipt, etc." />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={handleSavePayment}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-sm font-medium transition">Record Payment</button>
              <button onClick={() => { setShowForm(false); setSelectedTenantId(''); }}
                className="flex-1 bg-gray-800 hover:bg-gray-700 text-gray-300 py-2 rounded-lg text-sm font-medium transition">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Rent Roll Table */}
      {activeTenants.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
          <p className="text-gray-500">No active tenants to show.</p>
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-left">
                  <th className="px-4 py-3 text-xs text-gray-500 uppercase">Property / Unit</th>
                  <th className="px-4 py-3 text-xs text-gray-500 uppercase">Tenant</th>
                  <th className="px-4 py-3 text-xs text-gray-500 uppercase text-right">Due</th>
                  <th className="px-4 py-3 text-xs text-gray-500 uppercase text-right">Paid</th>
                  <th className="px-4 py-3 text-xs text-gray-500 uppercase text-right">Balance</th>
                  <th className="px-4 py-3 text-xs text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-xs text-gray-500 uppercase text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {activeTenants.map((t) => {
                  const unit = units.find((u) => u.id === t.unitId);
                  const prop = properties.find((p) => p.id === t.propertyId);
                  const due = getRentDueForMonth(t, viewMonth, viewYear);
                  const paid = getTotalPaidForPeriod(payments, t.id, viewMonth, viewYear);
                  const bal = due - paid;
                  const late = isPaymentLate(t, payments, viewMonth, viewYear, settings);

                  return (
                    <tr key={t.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                      <td className="px-4 py-3">
                        <div className="text-white">{prop?.address}</div>
                        <div className="text-xs text-gray-500">Unit {unit?.unitLabel}</div>
                      </td>
                      <td className="px-4 py-3 text-white">{t.firstName} {t.lastName}</td>
                      <td className="px-4 py-3 text-right text-gray-300">{formatCurrency(due)}</td>
                      <td className="px-4 py-3 text-right text-emerald-400">{formatCurrency(paid)}</td>
                      <td className={`px-4 py-3 text-right font-medium ${bal <= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {formatCurrency(bal)}
                      </td>
                      <td className="px-4 py-3">
                        {due === 0 ? (
                          <span className="text-xs text-gray-600">N/A</span>
                        ) : bal <= 0 ? (
                          <span className="text-xs text-emerald-400 font-medium">Paid</span>
                        ) : late ? (
                          <span className="text-xs text-red-400 font-medium">Late</span>
                        ) : paid > 0 ? (
                          <span className="text-xs text-yellow-400 font-medium">Partial</span>
                        ) : (
                          <span className="text-xs text-gray-400">Unpaid</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {bal > 0 && due > 0 && (
                          <button onClick={() => openPaymentForm(t.id)}
                            className="text-emerald-400 hover:text-emerald-300 text-xs font-medium">Record</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-gray-700 font-medium">
                  <td className="px-4 py-3 text-gray-400" colSpan={2}>Totals</td>
                  <td className="px-4 py-3 text-right text-gray-300">
                    {formatCurrency(activeTenants.reduce((s, t) => s + getRentDueForMonth(t, viewMonth, viewYear), 0))}
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-400">
                    {formatCurrency(activeTenants.reduce((s, t) => s + getTotalPaidForPeriod(payments, t.id, viewMonth, viewYear), 0))}
                  </td>
                  <td className="px-4 py-3 text-right text-white">
                    {formatCurrency(activeTenants.reduce((s, t) => s + getBalance(t, payments, viewMonth, viewYear), 0))}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Payment History for this month */}
      {(() => {
        const monthPayments = payments.filter((p) => p.periodMonth === viewMonth && p.periodYear === viewYear)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        if (monthPayments.length === 0) return null;
        return (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-3">Payment History — {getMonthName(viewMonth)} {viewYear}</h3>
            <div className="space-y-2">
              {monthPayments.map((p) => {
                const tenant = tenants.find((t) => t.id === p.tenantId);
                return (
                  <div key={p.id} className="flex items-center justify-between bg-gray-800/30 rounded-lg px-3 py-2">
                    <div>
                      <span className="text-sm text-white">{tenant ? `${tenant.firstName} ${tenant.lastName}` : 'Unknown'}</span>
                      <span className="text-xs text-gray-500 ml-2">{formatDate(p.date)} via {p.method}</span>
                      {p.notes && <span className="text-xs text-gray-600 ml-2">({p.notes})</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-emerald-400">{formatCurrency(p.amount)}</span>
                      <button onClick={() => handleDeletePayment(p.id)} className="text-red-400 hover:text-red-300 text-xs">Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

// ─── REPORTS TAB ───
function ReportsTab({ properties, units, tenants, payments, settings, currentMonth, currentYear }: {
  properties: Property[]; units: Unit[]; tenants: Tenant[]; payments: Payment[];
  settings: Settings; currentMonth: number; currentYear: number;
}) {
  const [report, setReport] = useState<'rent-roll' | 'vacancy' | 'lease' | 'annual' | null>(null);
  const [reportYear, setReportYear] = useState(currentYear);

  const activeTenants = tenants.filter((t) => t.isActive);

  function handlePrint() {
    window.print();
  }

  return (
    <div className="space-y-6 animate-in">
      <h2 className="text-lg font-bold text-white no-print">Reports</h2>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        <button onClick={() => setReport('rent-roll')}
          className={`p-4 rounded-xl border text-left transition ${report === 'rent-roll' ? 'bg-emerald-900/30 border-emerald-700' : 'bg-gray-900 border-gray-800 hover:border-gray-700'}`}>
          <div className="text-white font-medium mb-1">Monthly Rent Roll</div>
          <div className="text-xs text-gray-500">All units, payment status</div>
        </button>
        <button onClick={() => setReport('vacancy')}
          className={`p-4 rounded-xl border text-left transition ${report === 'vacancy' ? 'bg-emerald-900/30 border-emerald-700' : 'bg-gray-900 border-gray-800 hover:border-gray-700'}`}>
          <div className="text-white font-medium mb-1">Vacancy Report</div>
          <div className="text-xs text-gray-500">Empty units and lost income</div>
        </button>
        <button onClick={() => setReport('lease')}
          className={`p-4 rounded-xl border text-left transition ${report === 'lease' ? 'bg-emerald-900/30 border-emerald-700' : 'bg-gray-900 border-gray-800 hover:border-gray-700'}`}>
          <div className="text-white font-medium mb-1">Lease Expiration</div>
          <div className="text-xs text-gray-500">Upcoming renewals needed</div>
        </button>
        <button onClick={() => setReport('annual')}
          className={`p-4 rounded-xl border text-left transition ${report === 'annual' ? 'bg-emerald-900/30 border-emerald-700' : 'bg-gray-900 border-gray-800 hover:border-gray-700'}`}>
          <div className="text-white font-medium mb-1">Annual Income</div>
          <div className="text-xs text-gray-500">For Schedule E tax filing</div>
        </button>
      </div>

      {report && (
        <div className="no-print flex items-center gap-3">
          <button onClick={handlePrint}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
            Print Report
          </button>
          {report === 'annual' && (
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-400">Year:</label>
              <select value={reportYear} onChange={(e) => setReportYear(parseInt(e.target.value))}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-white text-sm">
                {[currentYear - 2, currentYear - 1, currentYear].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          )}
          <button onClick={() => setReport(null)} className="text-gray-400 hover:text-white text-sm ml-auto">Close Report</button>
        </div>
      )}

      {/* Monthly Rent Roll Report */}
      {report === 'rent-roll' && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-1">Monthly Rent Roll Report</h3>
          <p className="text-sm text-gray-500 mb-4">{getMonthName(currentMonth)} {currentYear}</p>
          {properties.map((prop) => {
            const propUnits = units.filter((u) => u.propertyId === prop.id);
            if (propUnits.length === 0) return null;
            return (
              <div key={prop.id} className="mb-6">
                <h4 className="text-white font-semibold mb-2">{getPropertyAddress(prop)}</h4>
                <table className="w-full text-sm mb-2">
                  <thead>
                    <tr className="border-b border-gray-700 text-left">
                      <th className="py-2 text-xs text-gray-500">Unit</th>
                      <th className="py-2 text-xs text-gray-500">Tenant</th>
                      <th className="py-2 text-xs text-gray-500 text-right">Rent Due</th>
                      <th className="py-2 text-xs text-gray-500 text-right">Paid</th>
                      <th className="py-2 text-xs text-gray-500 text-right">Balance</th>
                      <th className="py-2 text-xs text-gray-500">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {propUnits.map((u) => {
                      const tenant = activeTenants.find((t) => t.unitId === u.id);
                      const due = tenant ? getRentDueForMonth(tenant, currentMonth, currentYear) : 0;
                      const paid = tenant ? getTotalPaidForPeriod(payments, tenant.id, currentMonth, currentYear) : 0;
                      const bal = due - paid;
                      return (
                        <tr key={u.id} className="border-b border-gray-800/50">
                          <td className="py-2 text-white">Unit {u.unitLabel}</td>
                          <td className="py-2 text-gray-300">{tenant ? `${tenant.firstName} ${tenant.lastName}` : 'VACANT'}</td>
                          <td className="py-2 text-right text-gray-300">{formatCurrency(due)}</td>
                          <td className="py-2 text-right text-emerald-400">{formatCurrency(paid)}</td>
                          <td className={`py-2 text-right ${bal > 0 ? 'text-red-400' : 'text-emerald-400'}`}>{formatCurrency(bal)}</td>
                          <td className="py-2 text-xs">{!tenant ? <span className="text-gray-500">Vacant</span> : bal <= 0 ? <span className="text-emerald-400">Paid</span> : <span className="text-red-400">Due</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      )}

      {/* Vacancy Report */}
      {report === 'vacancy' && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-1">Vacancy Report</h3>
          <p className="text-sm text-gray-500 mb-4">As of {new Date().toLocaleDateString()}</p>
          {(() => {
            const vacant = units.filter((u) => !activeTenants.some((t) => t.unitId === u.id));
            const lostIncome = vacant.reduce((s, u) => s + u.monthlyRent, 0);
            return (
              <>
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <StatCard label="Total Units" value={`${units.length}`} />
                  <StatCard label="Vacant" value={`${vacant.length}`} color={vacant.length > 0 ? 'text-yellow-400' : 'text-emerald-400'} />
                  <StatCard label="Lost Income/mo" value={formatCurrency(lostIncome)} color="text-red-400" />
                </div>
                {vacant.length === 0 ? (
                  <p className="text-sm text-gray-500">No vacancies. All units are occupied.</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-700 text-left">
                        <th className="py-2 text-xs text-gray-500">Property</th>
                        <th className="py-2 text-xs text-gray-500">Unit</th>
                        <th className="py-2 text-xs text-gray-500">Bedrooms</th>
                        <th className="py-2 text-xs text-gray-500 text-right">Rent</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vacant.map((u) => {
                        const prop = properties.find((p) => p.id === u.propertyId);
                        return (
                          <tr key={u.id} className="border-b border-gray-800/50">
                            <td className="py-2 text-white">{prop?.address}</td>
                            <td className="py-2 text-gray-300">Unit {u.unitLabel}</td>
                            <td className="py-2 text-gray-300">{u.bedrooms}</td>
                            <td className="py-2 text-right text-gray-300">{formatCurrency(u.monthlyRent)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* Lease Expiration Report */}
      {report === 'lease' && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-1">Lease Expiration Report</h3>
          <p className="text-sm text-gray-500 mb-4">Active tenants sorted by lease end date</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700 text-left">
                <th className="py-2 text-xs text-gray-500">Tenant</th>
                <th className="py-2 text-xs text-gray-500">Property / Unit</th>
                <th className="py-2 text-xs text-gray-500">Lease End</th>
                <th className="py-2 text-xs text-gray-500">Days Left</th>
                <th className="py-2 text-xs text-gray-500">Status</th>
              </tr>
            </thead>
            <tbody>
              {activeTenants
                .sort((a, b) => new Date(a.leaseEnd).getTime() - new Date(b.leaseEnd).getTime())
                .map((t) => {
                  const unit = units.find((u) => u.id === t.unitId);
                  const prop = properties.find((p) => p.id === t.propertyId);
                  const days = getDaysUntilExpiration(t);
                  const status = getLeaseStatus(t);
                  return (
                    <tr key={t.id} className="border-b border-gray-800/50">
                      <td className="py-2 text-white">{t.firstName} {t.lastName}</td>
                      <td className="py-2 text-gray-300">{prop?.address} — Unit {unit?.unitLabel}</td>
                      <td className="py-2 text-gray-300">{formatDate(t.leaseEnd)}</td>
                      <td className={`py-2 ${days <= 30 ? 'text-red-400' : days <= 90 ? 'text-orange-400' : 'text-gray-300'}`}>
                        {days > 0 ? `${days} days` : `${Math.abs(days)} days ago`}
                      </td>
                      <td className={`py-2 text-xs font-medium ${getLeaseStatusColor(status)}`}>{getLeaseStatusLabel(status)}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      {/* Annual Income Report */}
      {report === 'annual' && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="text-lg font-bold text-white mb-1">Annual Income Summary — {reportYear}</h3>
          <p className="text-sm text-gray-500 mb-4">For Schedule E (IRS Form 1040)</p>
          {properties.map((prop) => {
            const propUnits = units.filter((u) => u.propertyId === prop.id);
            const propPayments = payments.filter((p) => p.propertyId === prop.id && p.periodYear === reportYear);
            const monthlyTotals: number[] = [];
            for (let m = 0; m < 12; m++) {
              monthlyTotals.push(
                propPayments.filter((p) => p.periodMonth === m).reduce((s, p) => s + p.amount, 0)
              );
            }
            const annualTotal = monthlyTotals.reduce((s, v) => s + v, 0);
            const annualMortgage = prop.mortgageAmount * 12;

            return (
              <div key={prop.id} className="mb-6">
                <h4 className="text-white font-semibold mb-2">{getPropertyAddress(prop)}</h4>
                <p className="text-xs text-gray-500 mb-2">{propUnits.length} units | Type: {prop.type}</p>
                <table className="w-full text-sm mb-2">
                  <thead>
                    <tr className="border-b border-gray-700 text-left">
                      <th className="py-1 text-xs text-gray-500">Month</th>
                      <th className="py-1 text-xs text-gray-500 text-right">Income</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyTotals.map((total, m) => (
                      <tr key={m} className="border-b border-gray-800/30">
                        <td className="py-1 text-gray-300">{getMonthName(m)}</td>
                        <td className="py-1 text-right text-gray-300">{formatCurrency(total)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-gray-700 font-medium">
                      <td className="py-2 text-white">Total Gross Income</td>
                      <td className="py-2 text-right text-emerald-400">{formatCurrency(annualTotal)}</td>
                    </tr>
                    {prop.mortgageAmount > 0 && (
                      <tr>
                        <td className="py-1 text-gray-400">Less: Mortgage Payments</td>
                        <td className="py-1 text-right text-red-400">({formatCurrency(annualMortgage)})</td>
                      </tr>
                    )}
                    {prop.mortgageAmount > 0 && (
                      <tr className="border-t border-gray-700">
                        <td className="py-2 text-white font-medium">Net Income</td>
                        <td className={`py-2 text-right font-medium ${annualTotal - annualMortgage >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {formatCurrency(annualTotal - annualMortgage)}
                        </td>
                      </tr>
                    )}
                  </tfoot>
                </table>
              </div>
            );
          })}
          {properties.length > 1 && (
            <div className="border-t border-gray-700 pt-3 mt-3">
              <div className="flex justify-between items-center">
                <span className="text-white font-semibold">Total Portfolio Income ({reportYear})</span>
                <span className="text-emerald-400 font-bold text-lg">
                  {formatCurrency(payments.filter((p) => p.periodYear === reportYear).reduce((s, p) => s + p.amount, 0))}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
