import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import crypto from 'crypto';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import { addHours } from '../src/lib/dates.js';
import { hashToken } from '../src/lib/tokens.js';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}

function createVerificationToken(_userId: string) {
  const rawToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(rawToken);
  return { rawToken, tokenHash };
}

describe('Auth routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers a new user', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email: uniqueEmail('test'),
        password: 'Password123',
        firstName: 'Test',
        lastName: 'User',
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body).toHaveProperty('accessToken');
    expect(body).toHaveProperty('refreshToken');
    expect(body).toHaveProperty('expiresIn');
  });

  it('rejects duplicate registration', async () => {
    const email = uniqueEmail('dup');

    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    expect(response.statusCode).toBe(409);
  });

  it('logs in with valid credentials', async () => {
    const email = uniqueEmail('login');

    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email,
        password: 'Password123',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body).toHaveProperty('accessToken');
    expect(body).toHaveProperty('refreshToken');
  });

  it('rejects invalid credentials', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: uniqueEmail('unknown'),
        password: 'Password123',
      },
    });

    expect(response.statusCode).toBe(401);
  });

  it('refreshes tokens', async () => {
    const email = uniqueEmail('refresh');
    const registerResponse = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const { refreshToken } = registerResponse.json();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/refresh',
      payload: { refreshToken },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body).toHaveProperty('accessToken');
    expect(body).toHaveProperty('refreshToken');
    expect(body.refreshToken).not.toBe(refreshToken);
  });

  it('accesses protected route with valid token', async () => {
    const email = uniqueEmail('protected');
    const registerResponse = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const { accessToken } = registerResponse.json();

    const response = await app.inject({
      method: 'GET',
      url: '/users/me',
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toHaveProperty('email', email);
  });

  it('rejects protected route without token', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/users/me',
    });

    expect(response.statusCode).toBe(401);
  });

  it('creates an email verification token on registration', async () => {
    const email = uniqueEmail('verify');

    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const user = await app.prisma.user.findUnique({
      where: { email },
      include: { emailVerificationToken: true },
    });

    expect(user?.emailVerificationToken).toBeTruthy();
    expect(user?.emailVerified).toBeNull();
  });

  it('verifies email with valid token', async () => {
    const email = uniqueEmail('verify-ok');

    const registerResponse = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const { accessToken } = registerResponse.json();

    const user = await app.prisma.user.findUnique({ where: { email } });
    expect(user).toBeTruthy();

    await app.prisma.emailVerificationToken.deleteMany({
      where: { userId: user!.id },
    });

    const { rawToken } = createVerificationToken(user!.id);
    await app.prisma.emailVerificationToken.create({
      data: {
        userId: user!.id,
        tokenHash: hashToken(rawToken),
        expiresAt: addHours(new Date(), 24),
      },
    });

    const response = await app.inject({
      method: 'GET',
      url: `/auth/verify-email?token=${rawToken}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ success: true });

    const verifiedUser = await app.prisma.user.findUnique({ where: { email } });
    expect(verifiedUser?.emailVerified).toBeTruthy();

    const accessResponse = await app.inject({
      method: 'GET',
      url: '/users/me',
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    });

    expect(accessResponse.statusCode).toBe(200);
  });

  it('resends verification email when authenticated', async () => {
    const email = uniqueEmail('resend');

    const registerResponse = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const { accessToken } = registerResponse.json();

    const response = await app.inject({
      method: 'POST',
      url: '/auth/resend-verification',
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
      payload: { force: true },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ success: true });
  });

  it('requests password reset for existing user', async () => {
    const email = uniqueEmail('forgot');

    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/auth/forgot-password',
      payload: { email },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.success).toBe(true);

    const user = await app.prisma.user.findUnique({
      where: { email },
      include: { passwordResetToken: true },
    });
    expect(user?.passwordResetToken).toBeTruthy();
  });

  it('returns success for unknown email on forgot-password', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/forgot-password',
      payload: { email: uniqueEmail('unknown') },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().success).toBe(true);
  });

  it('resets password with valid token', async () => {
    const email = uniqueEmail('reset');

    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const user = await app.prisma.user.findUnique({ where: { email } });
    expect(user).toBeTruthy();

    const rawToken = crypto.randomBytes(48).toString('hex');
    await app.prisma.passwordResetToken.create({
      data: {
        userId: user!.id,
        tokenHash: hashToken(rawToken),
        expiresAt: addHours(new Date(), 1),
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/auth/reset-password',
      payload: {
        token: rawToken,
        password: 'NewPassword456',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().success).toBe(true);

    const loginResponse = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email,
        password: 'NewPassword456',
      },
    });

    expect(loginResponse.statusCode).toBe(200);
  });

  it('rejects reset with invalid or expired token', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/reset-password',
      payload: {
        token: crypto.randomBytes(48).toString('hex'),
        password: 'NewPassword456',
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().success).toBe(false);
  });

  it('updates fitness profile when authenticated', async () => {
    const email = uniqueEmail('fitness');

    const registerResponse = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const { accessToken } = registerResponse.json();

    const response = await app.inject({
      method: 'PATCH',
      url: '/fitness-profile',
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
      payload: {
        goals: ['ENDURANCE', 'WELLNESS'],
        activities: ['RUNNING', 'YOGA'],
        level: 'INTERMEDIATE',
        frequency: 'THREE_WEEK',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.goals).toEqual(['ENDURANCE', 'WELLNESS']);
    expect(body.activities).toEqual(['RUNNING', 'YOGA']);
    expect(body.level).toBe('INTERMEDIATE');
    expect(body.frequency).toBe('THREE_WEEK');
  });

  it('rejects more than 3 fitness goals', async () => {
    const email = uniqueEmail('fitness-goals');

    const registerResponse = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const { accessToken } = registerResponse.json();

    const response = await app.inject({
      method: 'PATCH',
      url: '/fitness-profile',
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
      payload: {
        goals: ['WEIGHT_LOSS', 'MUSCLE_GAIN', 'ENDURANCE', 'FLEXIBILITY'],
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('returns 404 when fitness profile does not exist', async () => {
    const email = uniqueEmail('fitness-missing');

    const registerResponse = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const { accessToken } = registerResponse.json();

    await app.prisma.fitnessProfile.deleteMany({ where: {} });

    const response = await app.inject({
      method: 'GET',
      url: '/fitness-profile',
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.statusCode).toBe(404);
  });

  it('returns wallet balance and lists credit packages', async () => {
    const email = uniqueEmail('wallet');

    const registerResponse = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const { accessToken } = registerResponse.json();

    const walletResponse = await app.inject({
      method: 'GET',
      url: '/wallet',
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    });

    expect(walletResponse.statusCode).toBe(200);
    expect(walletResponse.json()).toEqual({
      balance: 0,
      employerBalance: 0,
      employeeBalance: 0,
      promotionalBalance: 0,
    });

    const packagesResponse = await app.inject({
      method: 'GET',
      url: '/wallet/packages',
    });

    expect(packagesResponse.statusCode).toBe(200);
    const packages = packagesResponse.json();
    expect(Array.isArray(packages)).toBe(true);
    expect(packages.length).toBeGreaterThan(0);
    expect(packages[0]).toHaveProperty('id');
    expect(packages[0]).toHaveProperty('credits');
    expect(packages[0]).toHaveProperty('price');
  });

  it('simulates a purchase and credits wallet in non-production', async () => {
    const email = uniqueEmail('wallet-simulate');

    const registerResponse = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        email,
        password: 'Password123',
      },
    });

    const { accessToken } = registerResponse.json();

    const response = await app.inject({
      method: 'POST',
      url: '/wallet/simulate',
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
      payload: { packageId: 'regular' },
    });

    expect(response.statusCode).toBe(200);
    const wallet = response.json();
    expect(wallet.balance).toBe(30);

    const transactionsResponse = await app.inject({
      method: 'GET',
      url: '/wallet/transactions',
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    });

    expect(transactionsResponse.statusCode).toBe(200);
    const transactions = transactionsResponse.json();
    expect(transactions.length).toBe(1);
    expect(transactions[0].type).toBe('PURCHASE');
  });

  it('lists facilities with distance filter', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/facilities?lat=48.8566&lng=2.3522&maxDistanceKm=50&limit=5',
    });

    expect(response.statusCode).toBe(200);
    const facilities = response.json();
    expect(Array.isArray(facilities)).toBe(true);
    expect(facilities.length).toBeGreaterThan(0);
    expect(facilities[0]).toHaveProperty('distanceKm');
    expect(facilities[0]).toHaveProperty('rating');
    expect(facilities[0]).toHaveProperty('activities');
    expect(facilities[0]).toHaveProperty('partnershipStatus');
    expect(facilities[0]).toHaveProperty('isDemoCatalogueEntry');
  });

  it('filters facilities by activity', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/facilities?activity=YOGA',
    });

    expect(response.statusCode).toBe(200);
    const facilities = response.json();
    expect(facilities.every((f: { activities: string[] }) => f.activities.includes('YOGA'))).toBe(
      true
    );
  });

  it('returns facility detail and slots', async () => {
    const facility = await app.prisma.facility.findFirst();
    expect(facility).toBeTruthy();

    const detailResponse = await app.inject({
      method: 'GET',
      url: `/facilities/${facility!.id}`,
    });

    expect(detailResponse.statusCode).toBe(200);
    const detail = detailResponse.json();
    expect(detail.id).toBe(facility!.id);

    const slotsResponse = await app.inject({
      method: 'GET',
      url: `/facilities/${facility!.id}/slots`,
    });

    expect(slotsResponse.statusCode).toBe(200);
    const slots = slotsResponse.json();
    expect(Array.isArray(slots)).toBe(true);
    expect(slots.length).toBeGreaterThan(0);
    expect(slots[0]).toHaveProperty('startAt');
    expect(slots[0]).toHaveProperty('creditCost');
  });

  it('only exposes pilot and active facilities in production', async () => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousDemoCatalogue = process.env.ENABLE_DEMO_CATALOG;
    process.env.NODE_ENV = 'production';
    delete process.env.ENABLE_DEMO_CATALOG;

    try {
      const response = await app.inject({
        method: 'GET',
        url: '/facilities?limit=100',
      });

      expect(response.statusCode).toBe(200);
      const facilities = response.json() as Array<{
        partnershipStatus: string;
        isDemoCatalogueEntry: boolean;
      }>;
      expect(facilities.length).toBeGreaterThan(0);
      expect(
        facilities.every((facility) =>
          ['PILOT', 'ACTIVE'].includes(facility.partnershipStatus)
        )
      ).toBe(true);
      expect(facilities.every((facility) => !facility.isDemoCatalogueEntry)).toBe(true);
    } finally {
      process.env.NODE_ENV = previousNodeEnv;
      if (previousDemoCatalogue === undefined) {
        delete process.env.ENABLE_DEMO_CATALOG;
      } else {
        process.env.ENABLE_DEMO_CATALOG = previousDemoCatalogue;
      }
    }
  });
});
