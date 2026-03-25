export interface Property {
  id: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  type: 'single-family' | 'duplex' | 'triplex' | 'fourplex' | 'apartment' | 'condo' | 'townhouse';
  purchaseDate: string;
  mortgageAmount: number;
  notes: string;
  createdAt: string;
}

export interface Unit {
  id: string;
  propertyId: string;
  unitLabel: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  monthlyRent: number;
  isOccupied: boolean;
}

export interface Tenant {
  id: string;
  unitId: string;
  propertyId: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  leaseStart: string;
  leaseEnd: string;
  monthlyRent: number;
  securityDeposit: number;
  isActive: boolean;
  notes: string;
  createdAt: string;
}

export type PaymentMethod = 'cash' | 'check' | 'venmo' | 'zelle' | 'online' | 'money-order' | 'other';

export interface Payment {
  id: string;
  tenantId: string;
  unitId: string;
  propertyId: string;
  amount: number;
  date: string;
  method: PaymentMethod;
  periodMonth: number;
  periodYear: number;
  notes: string;
  createdAt: string;
}

export interface Settings {
  gracePeriodDays: number;
  lateFeeAmount: number;
  companyName: string;
}

export type LeaseStatus = 'active' | 'month-to-month' | 'expiring-soon' | 'expired';

export type Tab = 'dashboard' | 'properties' | 'tenants' | 'payments' | 'reports';
