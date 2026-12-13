const bcrypt = require('bcrypt');
const { prisma, resetDatabase, createUser } = require('./helpers');

const env = { ADMIN_NAME: 'Root', ADMIN_EMAIL: 'Admin@Example.com', ADMIN_PASSWORD: 'S3cure-Admin!' };
const seedAdmin = (values) => require('../src/services/seedAdmin')(values);

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('initial admin seed', () => {
  test('creates an ADMIN from environment values with a bcrypt hash', async () => {
    await seedAdmin(env);
    const admin = await prisma.user.findUnique({ where: { email: 'admin@example.com' } });

    expect(admin.role).toBe('ADMIN');
    expect(await bcrypt.compare(env.ADMIN_PASSWORD, admin.passwordHash)).toBe(true);
  });

  test('can be run twice without creating a second admin', async () => {
    await seedAdmin(env);
    await seedAdmin(env);
    expect(await prisma.user.count()).toBe(1);
  });

  test.each(['ADMIN_EMAIL', 'ADMIN_PASSWORD'])('refuses to run without %s', async (key) => {
    await expect(seedAdmin({ ...env, [key]: '' })).rejects.toThrow(/ADMIN_EMAIL and ADMIN_PASSWORD/);
  });

  test('never promotes an existing normal user to ADMIN', async () => {
    await createUser({ email: 'admin@example.com' });

    await expect(seedAdmin(env)).rejects.toThrow(/already belongs to a normal user/);
    expect((await prisma.user.findFirst()).role).toBe('USER');
  });
});
