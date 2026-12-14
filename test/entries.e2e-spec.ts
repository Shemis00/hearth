import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, loginAsAdmin, resetDatabase } from './app';

describe('publish rules', () => {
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

  it('lets an admin publish an entry that the public can read without a token', async () => {
    const adminToken = await loginAsAdmin(app);
    const draft = await createDraft(adminToken, 'secret-draft', 'Secret');
    const entry = await createDraft(adminToken, 'hello', 'Hello');

    assert.equal(draft.status, 'draft');
    assert.equal(draft.publishedAt, null);

    const published = await request(app.getHttpServer())
      .post(`/api/entries/${entry.id}/publish`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.equal(published.body.status, 'published');
    assert.equal(typeof published.body.publishedAt, 'string');

    const list = await request(app.getHttpServer()).get('/api/public/entries').expect(200);
    assert.equal(list.body.total, 1);
    assert.deepEqual(
      list.body.items.map((item: { slug: string }) => item.slug),
      ['hello'],
    );

    const single = await request(app.getHttpServer())
      .get('/api/public/entries/page/hello')
      .expect(200);
    assert.equal(single.body.slug, 'hello');
    assert.equal(single.body.title, 'Hello');
    assert.equal(single.body.status, 'published');
    assert.equal(single.body.type, 'page');

    await request(app.getHttpServer())
      .get('/api/public/entries/page/secret-draft')
      .expect(404);

    await request(app.getHttpServer())
      .get('/api/public/entries')
      .query({ status: 'draft' })
      .expect(400);
  });

  it('hides an entry again after it is unpublished', async () => {
    const adminToken = await loginAsAdmin(app);
    const entry = await createDraft(adminToken, 'hello', 'Hello');
    await request(app.getHttpServer())
      .post(`/api/entries/${entry.id}/publish`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(200);

    const unpublished = await request(app.getHttpServer())
      .post(`/api/entries/${entry.id}/unpublish`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.equal(unpublished.body.status, 'draft');
    assert.equal(unpublished.body.publishedAt, null);

    await request(app.getHttpServer()).get('/api/public/entries/page/hello').expect(404);
    const list = await request(app.getHttpServer()).get('/api/public/entries').expect(200);
    assert.deepEqual(list.body.items, []);
  });

  it('lets a content manager edit and publish any entry, and blocks readers and deletes', async () => {
    const adminToken = await loginAsAdmin(app);
    const registered = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'editor@example.com', password: 'reader-password' })
      .expect(201);
    const reader = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'reader@example.com', password: 'reader-password' })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/users/${registered.body.user.id}`)
      .set('authorization', `Bearer ${adminToken}`)
      .send({ role: 'content_manager' })
      .expect(200);

    const editorToken = registered.body.accessToken as string;
    const readerToken = reader.body.accessToken as string;
    const entry = await createDraft(adminToken, 'shared', 'Shared');

    await request(app.getHttpServer())
      .post('/api/entries')
      .send({ type: 'page', title: 'Anon', slug: 'anon' })
      .expect(401);

    await request(app.getHttpServer())
      .post(`/api/entries/${entry.id}/publish`)
      .set('authorization', `Bearer ${readerToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/entries')
      .set('authorization', `Bearer ${readerToken}`)
      .expect(403);

    const edited = await request(app.getHttpServer())
      .patch(`/api/entries/${entry.id}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'Edited by manager', body: 'updated' })
      .expect(200);
    assert.equal(edited.body.title, 'Edited by manager');
    assert.equal(edited.body.owner.email, 'admin@hearth.local');

    const published = await request(app.getHttpServer())
      .post(`/api/entries/${entry.id}/publish`)
      .set('authorization', `Bearer ${editorToken}`)
      .expect(200);
    assert.equal(published.body.status, 'published');

    const asReader = await request(app.getHttpServer())
      .get('/api/public/entries/page/shared')
      .set('authorization', `Bearer ${readerToken}`)
      .expect(200);
    assert.equal(asReader.body.title, 'Edited by manager');

    await request(app.getHttpServer())
      .delete(`/api/entries/${entry.id}`)
      .set('authorization', `Bearer ${editorToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/entries/${entry.id}`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(204);

    await request(app.getHttpServer()).get('/api/public/entries/page/shared').expect(404);
  });

  it('rejects unknown types, bad slugs, status on create, and duplicate slugs', async () => {
    const adminToken = await loginAsAdmin(app);

    await request(app.getHttpServer())
      .post('/api/entries')
      .set('authorization', `Bearer ${adminToken}`)
      .send({ type: 'post', title: 'Blog', slug: 'blog', body: 'no' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/entries')
      .set('authorization', `Bearer ${adminToken}`)
      .send({ type: 'page', title: 'Bad', slug: 'Not A Slug', body: 'no' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/entries')
      .set('authorization', `Bearer ${adminToken}`)
      .send({ type: 'page', title: 'Live', slug: 'live', status: 'published' })
      .expect(400);

    await createDraft(adminToken, 'once', 'Once');
    await request(app.getHttpServer())
      .post('/api/entries')
      .set('authorization', `Bearer ${adminToken}`)
      .send({ type: 'page', title: 'Once more', slug: 'once', body: 'again' })
      .expect(409);
  });

  async function createDraft(
    token: string,
    slug: string,
    title: string,
  ): Promise<{ id: string; status: string; publishedAt: string | null }> {
    const response = await request(app.getHttpServer())
      .post('/api/entries')
      .set('authorization', `Bearer ${token}`)
      .send({ type: 'page', title, slug, body: 'Body copy' })
      .expect(201);
    return response.body;
  }
});
