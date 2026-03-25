import { Tenant, Payment, Unit, Property, LeaseStatus, Settings } from './types';

export function getLeaseStatus(tenant: Tenant): LeaseStatus {
  if (!tenant.isActive) return 'expired';
  const today = new Date();
  const end = new Date(tenant.leaseEnd);

  if (end < today) {
    const daysPast = Math.floor((today.getTime() - end.getTime()) / (1000 * 60 * 60 * 24));
    if (daysPast > 30) return 'expired';
    return 'month-to-month';
  }

  const daysUntil = Math.floor((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (daysUntil <= 90) return 'expiring-soon';
  return 'active';
}

export function getDaysUntilExpiration(tenant: Tenant): number {
  const today = new Date();
  const end = new Date(tenant.leaseEnd);
  return Math.floor((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getLeaseStatusLabel(status: LeaseStatus): string {
  switch (status) {
    case 'active': return 'Active';
    case 'month-to-month': return 'Month-to-Month';
    case 'expiring-soon': return 'Expiring Soon';
    case 'expired': return 'Expired';
  }
}

export function getLeaseStatusColor(status: LeaseStatus): string {
  switch (status) {
    case 'active': return 'text-emerald-400';
    case 'month-to-month': return 'text-yellow-400';
    case 'expiring-soon': return 'text-orange-400';
    case 'expired': return 'text-red-400';
  }
}

export function getRentDueForMonth(tenant: Tenant, month: number, year: number): number {
  const leaseStart = new Date(tenant.leaseStart);
  const leaseEnd = new Date(tenant.leaseEnd);
  const periodStart = new Date(year, month, 1);
  const periodEnd = new Date(year, month + 1, 0);

  if (periodStart > leaseEnd || periodEnd < leaseStart) return 0;
  if (!tenant.isActive && getLeaseStatus(tenant) === 'expired') return 0;
  return tenant.monthlyRent;
}

export function getPaymentsForPeriod(
  payments: Payment[],
  tenantId: string,
  month: number,
  year: number
): Payment[] {
  return payments.filter(
    (p) => p.tenantId === tenantId && p.periodMonth === month && p.periodYear === year
  );
}

export function getTotalPaidForPeriod(
  payments: Payment[],
  tenantId: string,
  month: number,
  year: number
): number {
  return getPaymentsForPeriod(payments, tenantId, month, year).reduce(
    (sum, p) => sum + p.amount,
    0
  );
}

export function isPaymentLate(
  tenant: Tenant,
  payments: Payment[],
  month: number,
  year: number,
  settings: Settings
): boolean {
  const due = getRentDueForMonth(tenant, month, year);
  if (due === 0) return false;
  const paid = getTotalPaidForPeriod(payments, tenant.id, month, year);
  if (paid >= due) return false;

  const today = new Date();
  const dueDate = new Date(year, month, 1 + settings.gracePeriodDays);
  return today > dueDate;
}

export function getBalance(
  tenant: Tenant,
  payments: Payment[],
  month: number,
  year: number
): number {
  const due = getRentDueForMonth(tenant, month, year);
  const paid = getTotalPaidForPeriod(payments, tenant.id, month, year);
  return due - paid;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getMonthName(month: number): string {
  return new Date(2024, month, 1).toLocaleDateString('en-US', { month: 'long' });
}

export function getPropertyAddress(property: Property): string {
  return `${property.address}, ${property.city}, ${property.state} ${property.zip}`;
}

export function getUnitLabel(unit: Unit, property: Property): string {
  const addr = property.address;
  if (unit.unitLabel && unit.unitLabel !== 'Main') {
    return `${addr} — Unit ${unit.unitLabel}`;
  }
  return addr;
}

export function getOccupancyRate(units: Unit[], tenants: Tenant[]): number {
  if (units.length === 0) return 0;
  const activeTenants = tenants.filter((t) => t.isActive);
  const occupiedUnitIds = new Set(activeTenants.map((t) => t.unitId));
  return (occupiedUnitIds.size / units.length) * 100;
}

export function getTotalMonthlyIncome(units: Unit[]): number {
  return units.reduce((sum, u) => sum + u.monthlyRent, 0);
}
