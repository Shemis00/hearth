import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { INestApplication } from '@nestjs/common';
import { readFileSync } from 'fs';
import request from 'supertest';
import { buildOpenApiDocument } from '../src/openapi';
import { createTestApp, login, loginAsAdmin, resetDatabase } from './app';
import { TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD } from './constants';

describe('auth', () => {
  let app: INestApplication;

  before(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(app);
  });

  after(async () => {
    await app.close();
  });

  it('serves health and the sample content type without a token', async () => {
    const root = await request(app.getHttpServer()).get('/api').expect(200);
    assert.equal(root.body.name, 'Hearth CMS API');
    assert.equal(root.body.health, '/api/health');
    assert.equal(root.body.publicEntries, '/api/public/entries');

    await request(app.getHttpServer()).get('/api/health').expect(200).expect({ status: 'ok' });

    const types = await request(app.getHttpServer()).get('/api/content-types').expect(200);
    assert.deepEqual(
      types.body.items.map((item: { key: string }) => item.key),
      ['page'],
    );
  });

  it('registers a user, logs in, and returns that user from /auth/me', async () => {
    const registered = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'Reader@Example.com', password: 'reader-password' })
      .expect(201);

    assert.equal(registered.body.user.email, 'reader@example.com');
    assert.equal(registered.body.user.role, 'user');
    assert.equal(registered.body.user.passwordHash, undefined);
    assert.equal(typeof registered.body.accessToken, 'string');

    const me = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('authorization', `Bearer ${registered.body.accessToken}`)
      .expect(200);

    assert.equal(me.body.email, 'reader@example.com');
    assert.equal(me.body.role, 'user');
  });

  it('rejects duplicate emails, short passwords, and a chosen role', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'reader@example.com', password: 'reader-password' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'reader@example.com', password: 'reader-password' })
      .expect(409);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: TEST_ADMIN_EMAIL, password: 'reader-password' })
      .expect(409);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'short@example.com', password: 'short' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: 'role@example.com',
        password: 'reader-password',
        role: 'admin',
      })
      .expect(400);
  });

  it('rejects bad logins and missing tokens', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: 'wrong-password' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'missing@example.com', password: 'reader-password' })
      .expect(401);

    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('authorization', 'Bearer not-a-token')
      .expect(401);
  });

  it('lets an admin manage roles and keeps the role on the existing token', async () => {
    const registered = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'editor@example.com', password: 'reader-password' })
      .expect(201);
    const userToken = registered.body.accessToken as string;
    const userId = registered.body.user.id as string;

    await request(app.getHttpServer())
      .get('/api/users')
      .set('authorization', `Bearer ${userToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/entries')
      .set('authorization', `Bearer ${userToken}`)
      .send({ type: 'page', title: 'Nope', slug: 'nope', body: 'no' })
      .expect(403);

    const adminToken = await loginAsAdmin(app);
    const users = await request(app.getHttpServer())
      .get('/api/users')
      .set('authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.deepEqual(
      users.body.items.map((user: { email: string }) => user.email).sort(),
      [TEST_ADMIN_EMAIL, 'editor@example.com'].sort(),
    );

    const admin = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('authorization', `Bearer ${adminToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/users/${admin.body.id}`)
      .set('authorization', `Bearer ${adminToken}`)
      .send({ role: 'user' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/users/${userId}`)
      .set('authorization', `Bearer ${adminToken}`)
      .send({ role: 'content_manager' })
      .expect(200);

    const created = await request(app.getHttpServer())
      .post('/api/entries')
      .set('authorization', `Bearer ${userToken}`)
      .send({ type: 'page', title: 'From editor', slug: 'from-editor', body: 'yes' })
      .expect(201);
    assert.equal(created.body.status, 'draft');

    await request(app.getHttpServer())
      .get('/api/users')
      .set('authorization', `Bearer ${userToken}`)
      .expect(403);
  });

  it('logs in the seeded admin', async () => {
    const token = await login(app, TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD);
    const me = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('authorization', `Bearer ${token}`)
      .expect(200);
    assert.equal(me.body.role, 'admin');
  });

  it('checks the committed OpenAPI spec against the running API', () => {
    const document = buildOpenApiDocument(app);
    const committed = JSON.parse(readFileSync('openapi.json', 'utf8')) as {
      info: { title: string };
      paths: Record<string, unknown>;
      components: { securitySchemes: { bearer: { scheme: string } } };
    };

    const required = [
      '/api',
      '/api/health',
      '/api/auth/register',
      '/api/auth/login',
      '/api/auth/me',
      '/api/users',
      '/api/users/{id}',
      '/api/content-types',
      '/api/entries',
      '/api/entries/{id}',
      '/api/entries/{id}/publish',
      '/api/entries/{id}/unpublish',
      '/api/public/entries',
      '/api/public/entries/{type}/{slug}',
    ];

    for (const path of required) {
      assert.ok(Object.hasOwn(document.paths, path), path);
    }
    assert.deepEqual(
      Object.keys(committed.paths).sort(),
      Object.keys(document.paths).sort(),
    );
    assert.equal(committed.info.title, 'Hearth CMS API');
    assert.equal(committed.components.securitySchemes.bearer.scheme, 'bearer');
    const raw = JSON.stringify(committed);
    assert.match(raw, /content_manager/);
    assert.match(raw, /published/);
  });
});
