import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}

async function createUserWithRole(
  app: FastifyInstance,
  email: string,
  role: 'USER' | 'PARTNER' | 'ADMIN',
  password = 'Password123'
) {
  const hashedPassword = await bcrypt.hash(password, 10);
  return app.prisma.user.create({ data: { email, password: hashedPassword, role } });
}

async function loginUser(app: FastifyInstance, email: string, password = 'Password123') {
  const response = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password },
  });
  expect(response.statusCode).toBe(200);
  return response.json() as { accessToken: string };
}

async function createFacility(app: FastifyInstance, partnerId: string, name: string) {
  return app.prisma.facility.create({
    data: { partnerId, name, address: '1 Rue du Sport', latitude: 48.8566, longitude: 2.3522 },
  });
}

describe('Brand routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    global.fetch = vi.fn(() => Promise.resolve({ ok: true } as Response));
  });

  afterAll(async () => {
    await app.close();
  });

  // ─── CRUD ──────────────────────────────────────────────────────────────────

  it('creates a brand and makes the creator OWNER', async () => {
    const email = uniqueEmail('brand-create');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const response = await app.inject({
      method: 'POST',
      url: '/brands',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { name: 'FitChain', description: 'Mon réseau', website: 'https://fitchain.fr' },
    });

    expect(response.statusCode).toBe(201);
    const brand = response.json();
    expect(brand.name).toBe('FitChain');
    expect(brand.website).toBe('https://fitchain.fr');
    expect(brand.memberCount).toBe(1);
    expect(brand.facilityCount).toBe(0);

    // Verify role in DB
    const member = await app.prisma.brandMember.findFirst({ where: { brandId: brand.id } });
    expect(member?.role).toBe('OWNER');
  });

  it('rejects brand creation with invalid payload', async () => {
    const email = uniqueEmail('brand-create-invalid');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const response = await app.inject({
      method: 'POST',
      url: '/brands',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { name: '', website: 'not-a-url' },
    });

    expect(response.statusCode).toBe(400);
  });

  it('lists only the brands the authenticated user belongs to', async () => {
    const email1 = uniqueEmail('brand-list-1');
    const email2 = uniqueEmail('brand-list-2');
    await createUserWithRole(app, email1, 'PARTNER');
    await createUserWithRole(app, email2, 'PARTNER');
    const { accessToken: token1 } = await loginUser(app, email1);
    const { accessToken: token2 } = await loginUser(app, email2);

    await app.inject({
      method: 'POST',
      url: '/brands',
      headers: { authorization: `Bearer ${token1}` },
      payload: { name: 'Brand A' },
    });
    await app.inject({
      method: 'POST',
      url: '/brands',
      headers: { authorization: `Bearer ${token2}` },
      payload: { name: 'Brand B' },
    });

    const response = await app.inject({
      method: 'GET',
      url: '/brands',
      headers: { authorization: `Bearer ${token1}` },
    });

    expect(response.statusCode).toBe(200);
    const brands = response.json() as { name: string }[];
    const names = brands.map(b => b.name);
    expect(names).toContain('Brand A');
    expect(names).not.toContain('Brand B');
  });

  it('gets brand details for a member', async () => {
    const email = uniqueEmail('brand-get');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const created = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Get Brand' },
      })
    ).json();

    const response = await app.inject({
      method: 'GET',
      url: `/brands/${created.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().id).toBe(created.id);
  });

  it('returns 403 when a non-member tries to get brand details', async () => {
    const ownerEmail = uniqueEmail('brand-get-owner');
    const otherEmail = uniqueEmail('brand-get-other');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    await createUserWithRole(app, otherEmail, 'PARTNER');
    const { accessToken: ownerToken } = await loginUser(app, ownerEmail);
    const { accessToken: otherToken } = await loginUser(app, otherEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${ownerToken}` },
        payload: { name: 'Private Brand' },
      })
    ).json();

    const response = await app.inject({
      method: 'GET',
      url: `/brands/${brand.id}`,
      headers: { authorization: `Bearer ${otherToken}` },
    });

    expect(response.statusCode).toBe(403);
  });

  it('updates brand (ADMIN and above)', async () => {
    const email = uniqueEmail('brand-update');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Old Name' },
      })
    ).json();

    const response = await app.inject({
      method: 'PATCH',
      url: `/brands/${brand.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { name: 'New Name', description: 'Updated' },
    });

    expect(response.statusCode).toBe(200);
    const updated = response.json();
    expect(updated.name).toBe('New Name');
    expect(updated.description).toBe('Updated');
  });

  it('returns 403 when STAFF tries to update brand', async () => {
    const ownerEmail = uniqueEmail('brand-update-staff-owner');
    const staffEmail = uniqueEmail('brand-update-staff');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    await createUserWithRole(app, staffEmail, 'PARTNER');
    const { accessToken: ownerToken } = await loginUser(app, ownerEmail);
    const { accessToken: staffToken } = await loginUser(app, staffEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${ownerToken}` },
        payload: { name: 'Staff Test Brand' },
      })
    ).json();

    // Add staff member directly
    const staffUser = await app.prisma.user.findUniqueOrThrow({ where: { email: staffEmail } });
    await app.prisma.brandMember.create({
      data: { brandId: brand.id, userId: staffUser.id, role: 'STAFF' },
    });

    const response = await app.inject({
      method: 'PATCH',
      url: `/brands/${brand.id}`,
      headers: { authorization: `Bearer ${staffToken}` },
      payload: { name: 'Hacked Name' },
    });

    expect(response.statusCode).toBe(403);
  });

  it('deletes a brand (OWNER only)', async () => {
    const email = uniqueEmail('brand-delete');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'To Delete' },
      })
    ).json();

    const response = await app.inject({
      method: 'DELETE',
      url: `/brands/${brand.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(204);
    const deleted = await app.prisma.brand.findUnique({ where: { id: brand.id } });
    expect(deleted).toBeNull();
  });

  it('returns 403 when ADMIN tries to delete brand', async () => {
    const ownerEmail = uniqueEmail('brand-delete-admin-owner');
    const adminEmail = uniqueEmail('brand-delete-admin');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    await createUserWithRole(app, adminEmail, 'PARTNER');
    const { accessToken: ownerToken } = await loginUser(app, ownerEmail);
    const { accessToken: adminToken } = await loginUser(app, adminEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${ownerToken}` },
        payload: { name: 'Delete Guard Brand' },
      })
    ).json();

    const adminUser = await app.prisma.user.findUniqueOrThrow({ where: { email: adminEmail } });
    await app.prisma.brandMember.create({
      data: { brandId: brand.id, userId: adminUser.id, role: 'ADMIN' },
    });

    const response = await app.inject({
      method: 'DELETE',
      url: `/brands/${brand.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
    });

    expect(response.statusCode).toBe(403);
  });

  // ─── Facilities ─────────────────────────────────────────────────────────────

  it('assigns an owned facility to a brand', async () => {
    const email = uniqueEmail('brand-facility-assign');
    const partner = await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Facility Brand' },
      })
    ).json();

    const facility = await createFacility(app, partner.id, 'Salle Paris 1');

    const response = await app.inject({
      method: 'PUT',
      url: `/brands/${brand.id}/facilities/${facility.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(204);

    const updated = await app.prisma.facility.findUnique({ where: { id: facility.id } });
    expect(updated?.brandId).toBe(brand.id);
  });

  it('rejects assigning a facility owned by someone else', async () => {
    const ownerEmail = uniqueEmail('brand-fac-other-owner');
    const otherEmail = uniqueEmail('brand-fac-other-other');
    const other = await createUserWithRole(app, otherEmail, 'PARTNER');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    const { accessToken: ownerToken } = await loginUser(app, ownerEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${ownerToken}` },
        payload: { name: 'Guard Brand' },
      })
    ).json();

    const facility = await createFacility(app, other.id, "Salle d'autrui");

    const response = await app.inject({
      method: 'PUT',
      url: `/brands/${brand.id}/facilities/${facility.id}`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });

    expect(response.statusCode).toBe(400);
  });

  it('lists facilities of a brand', async () => {
    const email = uniqueEmail('brand-fac-list');
    const partner = await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Multi Salle' },
      })
    ).json();

    const f1 = await createFacility(app, partner.id, 'Salle Nord');
    const f2 = await createFacility(app, partner.id, 'Salle Sud');

    await app.inject({
      method: 'PUT',
      url: `/brands/${brand.id}/facilities/${f1.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });
    await app.inject({
      method: 'PUT',
      url: `/brands/${brand.id}/facilities/${f2.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    const response = await app.inject({
      method: 'GET',
      url: `/brands/${brand.id}/facilities`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const facilities = response.json() as { id: string }[];
    const ids = facilities.map(f => f.id);
    expect(ids).toContain(f1.id);
    expect(ids).toContain(f2.id);
  });

  it('removes a facility from a brand', async () => {
    const email = uniqueEmail('brand-fac-remove');
    const partner = await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Unassign Brand' },
      })
    ).json();

    const facility = await createFacility(app, partner.id, 'Salle à retirer');
    await app.inject({
      method: 'PUT',
      url: `/brands/${brand.id}/facilities/${facility.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    const response = await app.inject({
      method: 'DELETE',
      url: `/brands/${brand.id}/facilities/${facility.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(204);
    const updated = await app.prisma.facility.findUnique({ where: { id: facility.id } });
    expect(updated?.brandId).toBeNull();
  });

  // ─── Members ────────────────────────────────────────────────────────────────

  it('lists brand members', async () => {
    const ownerEmail = uniqueEmail('brand-members-list-owner');
    const memberEmail = uniqueEmail('brand-members-list-member');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    const memberUser = await createUserWithRole(app, memberEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, ownerEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Members Brand' },
      })
    ).json();

    await app.prisma.brandMember.create({
      data: { brandId: brand.id, userId: memberUser.id, role: 'STAFF' },
    });

    const response = await app.inject({
      method: 'GET',
      url: `/brands/${brand.id}/members`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const members = response.json() as { email: string; role: string }[];
    expect(members).toHaveLength(2);
    const emails = members.map(m => m.email);
    expect(emails).toContain(ownerEmail);
    expect(emails).toContain(memberEmail);
  });

  it('invites a new member by email', async () => {
    const ownerEmail = uniqueEmail('brand-invite-owner');
    const guestEmail = uniqueEmail('brand-invite-guest');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    await createUserWithRole(app, guestEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, ownerEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Invite Brand' },
      })
    ).json();

    const response = await app.inject({
      method: 'POST',
      url: `/brands/${brand.id}/members`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { email: guestEmail, role: 'ADMIN' },
    });

    expect(response.statusCode).toBe(201);
    const member = response.json();
    expect(member.email).toBe(guestEmail);
    expect(member.role).toBe('ADMIN');
  });

  it('returns 400 when inviting a non-existent email', async () => {
    const email = uniqueEmail('brand-invite-404');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Invite 404 Brand' },
      })
    ).json();

    const response = await app.inject({
      method: 'POST',
      url: `/brands/${brand.id}/members`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { email: 'nobody@nowhere.com', role: 'STAFF' },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe('Utilisateur introuvable.');
  });

  it('returns 400 when inviting a user already in the brand', async () => {
    const ownerEmail = uniqueEmail('brand-invite-dup-owner');
    const dupEmail = uniqueEmail('brand-invite-dup');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    await createUserWithRole(app, dupEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, ownerEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Dup Invite Brand' },
      })
    ).json();

    await app.inject({
      method: 'POST',
      url: `/brands/${brand.id}/members`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { email: dupEmail, role: 'STAFF' },
    });

    const response = await app.inject({
      method: 'POST',
      url: `/brands/${brand.id}/members`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { email: dupEmail, role: 'STAFF' },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toMatch(/déjà membre/);
  });

  it('returns 400 when trying to assign OWNER role via invite', async () => {
    const email = uniqueEmail('brand-invite-owner-role');
    const guestEmail = uniqueEmail('brand-invite-owner-role-guest');
    await createUserWithRole(app, email, 'PARTNER');
    await createUserWithRole(app, guestEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Owner Role Brand' },
      })
    ).json();

    // Route schema only allows ADMIN or STAFF — OWNER is rejected at validation
    const response = await app.inject({
      method: 'POST',
      url: `/brands/${brand.id}/members`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { email: guestEmail, role: 'OWNER' },
    });

    expect(response.statusCode).toBe(400);
  });

  it('updates a member role (OWNER only)', async () => {
    const ownerEmail = uniqueEmail('brand-role-update-owner');
    const memberEmail = uniqueEmail('brand-role-update-member');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    const memberUser = await createUserWithRole(app, memberEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, ownerEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Role Update Brand' },
      })
    ).json();

    await app.prisma.brandMember.create({
      data: { brandId: brand.id, userId: memberUser.id, role: 'STAFF' },
    });

    const response = await app.inject({
      method: 'PATCH',
      url: `/brands/${brand.id}/members/${memberUser.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { role: 'ADMIN' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().role).toBe('ADMIN');
  });

  it('returns 403 when ADMIN tries to update a member role', async () => {
    const ownerEmail = uniqueEmail('brand-role-guard-owner');
    const adminEmail = uniqueEmail('brand-role-guard-admin');
    const staffEmail = uniqueEmail('brand-role-guard-staff');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    const adminUser = await createUserWithRole(app, adminEmail, 'PARTNER');
    const staffUser = await createUserWithRole(app, staffEmail, 'PARTNER');
    const { accessToken: ownerToken } = await loginUser(app, ownerEmail);
    const { accessToken: adminToken } = await loginUser(app, adminEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${ownerToken}` },
        payload: { name: 'Role Guard Brand' },
      })
    ).json();

    await app.prisma.brandMember.createMany({
      data: [
        { brandId: brand.id, userId: adminUser.id, role: 'ADMIN' },
        { brandId: brand.id, userId: staffUser.id, role: 'STAFF' },
      ],
    });

    const response = await app.inject({
      method: 'PATCH',
      url: `/brands/${brand.id}/members/${staffUser.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { role: 'ADMIN' },
    });

    expect(response.statusCode).toBe(403);
  });

  it('removes a member from the brand', async () => {
    const ownerEmail = uniqueEmail('brand-remove-member-owner');
    const memberEmail = uniqueEmail('brand-remove-member');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    const memberUser = await createUserWithRole(app, memberEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, ownerEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Remove Member Brand' },
      })
    ).json();

    await app.prisma.brandMember.create({
      data: { brandId: brand.id, userId: memberUser.id, role: 'STAFF' },
    });

    const response = await app.inject({
      method: 'DELETE',
      url: `/brands/${brand.id}/members/${memberUser.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(204);
    const member = await app.prisma.brandMember.findUnique({
      where: { brandId_userId: { brandId: brand.id, userId: memberUser.id } },
    });
    expect(member).toBeNull();
  });

  it('returns 400 when trying to remove the OWNER', async () => {
    const ownerEmail = uniqueEmail('brand-remove-owner-self');
    const adminEmail = uniqueEmail('brand-remove-owner-admin');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    const adminUser = await createUserWithRole(app, adminEmail, 'PARTNER');
    const { accessToken: adminToken } = await loginUser(app, adminEmail);
    const { accessToken: ownerToken } = await loginUser(app, ownerEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${ownerToken}` },
        payload: { name: 'Remove Owner Brand' },
      })
    ).json();

    await app.prisma.brandMember.create({
      data: { brandId: brand.id, userId: adminUser.id, role: 'ADMIN' },
    });

    const ownerMember = await app.prisma.brandMember.findFirstOrThrow({
      where: { brandId: brand.id, role: 'OWNER' },
    });

    const response = await app.inject({
      method: 'DELETE',
      url: `/brands/${brand.id}/members/${ownerMember.userId}`,
      headers: { authorization: `Bearer ${adminToken}` },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toMatch(/propriétaire/);
  });

  // ─── Analytics ──────────────────────────────────────────────────────────────

  it('returns aggregated analytics across all brand facilities', async () => {
    const email = uniqueEmail('brand-analytics');
    const partner = await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { name: 'Analytics Brand' },
      })
    ).json();

    const f1 = await createFacility(app, partner.id, 'Salle Alpha');
    const f2 = await createFacility(app, partner.id, 'Salle Beta');
    await app.prisma.facility.updateMany({
      where: { id: { in: [f1.id, f2.id] } },
      data: { brandId: brand.id },
    });

    const userEmail = uniqueEmail('brand-analytics-user');
    const user = await createUserWithRole(app, userEmail, 'USER');

    const makeSlot = (facilityId: string) =>
      app.prisma.timeSlot.create({
        data: {
          facilityId,
          activityType: 'YOGA',
          startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          endAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
          capacity: 10,
          creditCost: 5,
        },
      });

    const slot1 = await makeSlot(f1.id);
    const slot2 = await makeSlot(f2.id);

    await app.prisma.booking.createMany({
      data: [
        {
          userId: user.id,
          slotId: slot1.id,
          status: 'CHECKED_IN',
          creditsDeducted: 5,
          checkedInAt: new Date(),
        },
        {
          userId: user.id,
          slotId: slot1.id,
          status: 'CHECKED_IN',
          creditsDeducted: 5,
          checkedInAt: new Date(),
        },
        {
          userId: user.id,
          slotId: slot2.id,
          status: 'CHECKED_IN',
          creditsDeducted: 5,
          checkedInAt: new Date(),
        },
      ],
    });

    const response = await app.inject({
      method: 'GET',
      url: `/brands/${brand.id}/analytics`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const analytics = response.json();
    expect(analytics.totalCheckIns).toBe(3);
    expect(analytics.totalRevenue).toBe(15);
    expect(analytics.facilities).toHaveLength(2);
    const alpha = analytics.facilities.find((f: { id: string }) => f.id === f1.id);
    expect(alpha.checkIns).toBe(2);
  });

  it('returns 403 for analytics when not a brand member', async () => {
    const ownerEmail = uniqueEmail('brand-analytics-403-owner');
    const otherEmail = uniqueEmail('brand-analytics-403-other');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    await createUserWithRole(app, otherEmail, 'PARTNER');
    const { accessToken: ownerToken } = await loginUser(app, ownerEmail);
    const { accessToken: otherToken } = await loginUser(app, otherEmail);

    const brand = (
      await app.inject({
        method: 'POST',
        url: '/brands',
        headers: { authorization: `Bearer ${ownerToken}` },
        payload: { name: 'Analytics 403 Brand' },
      })
    ).json();

    const response = await app.inject({
      method: 'GET',
      url: `/brands/${brand.id}/analytics`,
      headers: { authorization: `Bearer ${otherToken}` },
    });

    expect(response.statusCode).toBe(403);
  });

  // ─── Auth guard ─────────────────────────────────────────────────────────────

  it('returns 403 when a regular USER tries to access brands', async () => {
    const email = uniqueEmail('brand-user-guard');
    await createUserWithRole(app, email, 'USER');
    const { accessToken } = await loginUser(app, email);

    const response = await app.inject({
      method: 'GET',
      url: '/brands',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(403);
  });
});
