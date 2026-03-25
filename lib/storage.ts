import { Property, Unit, Tenant, Payment, Settings } from './types';

const KEYS = {
  properties: 'rr_properties',
  units: 'rr_units',
  tenants: 'rr_tenants',
  payments: 'rr_payments',
  settings: 'rr_settings',
} as const;

function get<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function set<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
}

export function getProperties(): Property[] {
  return get<Property[]>(KEYS.properties, []);
}

export function setProperties(properties: Property[]): void {
  set(KEYS.properties, properties);
}

export function getUnits(): Unit[] {
  return get<Unit[]>(KEYS.units, []);
}

export function setUnits(units: Unit[]): void {
  set(KEYS.units, units);
}

export function getTenants(): Tenant[] {
  return get<Tenant[]>(KEYS.tenants, []);
}

export function setTenants(tenants: Tenant[]): void {
  set(KEYS.tenants, tenants);
}

export function getPayments(): Payment[] {
  return get<Payment[]>(KEYS.payments, []);
}

export function setPayments(payments: Payment[]): void {
  set(KEYS.payments, payments);
}

export const DEFAULT_SETTINGS: Settings = {
  gracePeriodDays: 5,
  lateFeeAmount: 50,
  companyName: '',
};

export function getSettings(): Settings {
  return get<Settings>(KEYS.settings, DEFAULT_SETTINGS);
}

export function setSettings(settings: Settings): void {
  set(KEYS.settings, settings);
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}
