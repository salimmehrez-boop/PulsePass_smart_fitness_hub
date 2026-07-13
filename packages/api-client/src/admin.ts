import { api } from './client';
import type { Organization, OrganizationMember, SettlementBatch, Wallet } from './types';

export async function getOrganizations(): Promise<Organization[]> {
  return (await api.get('/organizations')) as Organization[];
}

export async function createOrganization(input: {
  name: string;
  slug: string;
  allowedEmailDomains?: string[];
}): Promise<Organization> {
  return (await api.post('/organizations', input)) as Organization;
}

export async function getOrganizationMembers(id: string): Promise<OrganizationMember[]> {
  return (await api.get(`/organizations/${id}/members`)) as OrganizationMember[];
}

export async function inviteOrganizationMember(
  id: string,
  input: { email: string; role?: 'EMPLOYEE' | 'ADMIN' },
): Promise<{ invitationToken: string; expiresAt: string }> {
  return (await api.post(`/organizations/${id}/invitations`, input)) as {
    invitationToken: string;
    expiresAt: string;
  };
}

export async function fundOrganizationMember(
  organizationId: string,
  memberId: string,
  amount: number,
): Promise<Wallet> {
  return (await api.post(`/organizations/${organizationId}/members/${memberId}/wallet`, {
    amount,
  })) as Wallet;
}

export async function refreshSettlements(): Promise<{
  noShowsMarked: number;
  payablesMadeEligible: number;
}> {
  return (await api.post('/admin/settlements/refresh')) as {
    noShowsMarked: number;
    payablesMadeEligible: number;
  };
}

export async function getSettlementBatches(): Promise<SettlementBatch[]> {
  return (await api.get('/admin/settlements/batches')) as SettlementBatch[];
}

export async function createSettlementBatch(
  periodStart: string,
  periodEnd: string,
): Promise<SettlementBatch> {
  return (await api.post('/admin/settlements/batches', { periodStart, periodEnd })) as SettlementBatch;
}

export async function updateSettlementBatch(
  id: string,
  status: 'APPROVED' | 'PROCESSING' | 'PAID' | 'FAILED',
  externalReference?: string,
): Promise<SettlementBatch> {
  return (await api.patch(`/admin/settlements/batches/${id}`, {
    status,
    externalReference,
  })) as SettlementBatch;
}
