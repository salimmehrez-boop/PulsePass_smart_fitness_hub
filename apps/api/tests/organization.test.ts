import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@corp.test`;
}

describe('Corporate organizations and invitation-only access', () => {
  let app: FastifyInstance;
  let adminToken: string;
  let organizationId: string;

  beforeAll(async () => {
    app = await buildApp();
    const email = uniqueEmail('org-admin');
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email, password: 'Password123' },
    });
    const user = await app.prisma.user.findUniqueOrThrow({ where: { email } });
    await app.prisma.user.update({ where: { id: user.id }, data: { role: 'ADMIN' } });
    const login = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email, password: 'Password123' },
    });
    adminToken = login.json().accessToken as string;
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    if (app) await app.close();
  });

  it('creates an employer with the agreed commercial defaults', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/organizations',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        name: 'Corporate Pilot',
        slug: `corporate-pilot-${Date.now()}`,
        allowedEmailDomains: ['corp.test'],
      },
    });
    expect(response.statusCode).toBe(201);
    const body = response.json();
    organizationId = body.id;
    expect(body).toMatchObject({
      employerContribution: 250,
      employeeContribution: 150,
      monthlyWalletCap: 400,
      setupFeeMad: 25000,
      minimumMonthlyFeeMad: 8000,
      activeEmployeeFeeMad: 35,
    });
  });

  it('invites and activates an eligible employee', async () => {
    const email = uniqueEmail('employee');
    const invited = await app.inject({
      method: 'POST',
      url: `/organizations/${organizationId}/invitations`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { email, role: 'EMPLOYEE' },
    });
    expect(invited.statusCode).toBe(201);
    const invitationToken = invited.json().invitationToken as string;

    vi.stubEnv('ALLOW_PUBLIC_REGISTRATION', 'false');
    const registered = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email, password: 'Password123', invitationToken },
    });
    expect(registered.statusCode).toBe(201);

    const membership = await app.prisma.organizationMember.findFirst({
      where: { organizationId, user: { email } },
    });
    expect(membership).toMatchObject({ status: 'ACTIVE', role: 'EMPLOYEE' });
    vi.stubEnv('ALLOW_PUBLIC_REGISTRATION', 'true');
  });

  it('resolves an organization administrator to the company portal', async () => {
    const email = uniqueEmail('company-admin');
    const invited = await app.inject({
      method: 'POST',
      url: `/organizations/${organizationId}/invitations`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { email, role: 'ADMIN' },
    });
    const invitationToken = invited.json().invitationToken as string;

    vi.stubEnv('ALLOW_PUBLIC_REGISTRATION', 'false');
    const registered = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email, password: 'Password123', invitationToken },
    });
    expect(registered.statusCode).toBe(201);
    const token = registered.json().accessToken as string;

    const profile = await app.inject({
      method: 'GET',
      url: '/users/me',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(profile.statusCode).toBe(200);
    expect(profile.json()).toMatchObject({
      portalRole: 'COMPANY',
      organization: { id: organizationId, memberRole: 'ADMIN' },
    });

    const dashboard = await app.inject({
      method: 'GET',
      url: `/organizations/${organizationId}/dashboard`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(dashboard.statusCode).toBe(200);
    expect(dashboard.json()).toMatchObject({ organization: { id: organizationId } });
    vi.stubEnv('ALLOW_PUBLIC_REGISTRATION', 'true');
  });

  it('lists employers and funds the employer wallet share', async () => {
    const listed = await app.inject({
      method: 'GET',
      url: '/organizations',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(listed.statusCode).toBe(200);
    expect(listed.json()).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: organizationId })])
    );

    const employee = await app.prisma.organizationMember.findFirstOrThrow({
      where: { organizationId, role: 'EMPLOYEE' },
    });
    const funded = await app.inject({
      method: 'POST',
      url: `/organizations/${organizationId}/members/${employee.id}/wallet`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { amount: 250 },
    });
    expect(funded.statusCode).toBe(200);
    expect(funded.json()).toMatchObject({ balance: 250, employerBalance: 250 });

    const transactions = await app.prisma.transaction.findMany({
      where: { organizationId, fundingSource: 'EMPLOYER' },
    });
    expect(transactions).toHaveLength(1);
    expect(transactions[0]?.amount).toBe(250);
  });

  it('rejects public registration when corporate-only mode is enabled', async () => {
    vi.stubEnv('ALLOW_PUBLIC_REGISTRATION', 'false');
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email: uniqueEmail('public'), password: 'Password123' },
    });
    expect(response.statusCode).toBe(403);
    vi.stubEnv('ALLOW_PUBLIC_REGISTRATION', 'true');
  });
});
