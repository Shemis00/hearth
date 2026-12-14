import 'reflect-metadata';
import './set-env';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { SeedService } from '../src/seed/seed.service';
import { ADMIN_DATABASE_URL, TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD } from './constants';

export async function createTestApp(): Promise<INestApplication> {
  await ensureTestDatabase();
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

export async function resetDatabase(app: INestApplication): Promise<void> {
  const dataSource = app.get(DataSource);
  await dataSource.query(
    'TRUNCATE TABLE "entries", "users" RESTART IDENTITY CASCADE',
  );
  await app.get(SeedService).run();
}

export async function login(
  app: INestApplication,
  email: string,
  password: string,
): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email, password })
    .expect(200);
  return response.body.accessToken as string;
}

export async function loginAsAdmin(app: INestApplication): Promise<string> {
  return login(app, TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD);
}

async function ensureTestDatabase(): Promise<void> {
  const client = new Client({ connectionString: ADMIN_DATABASE_URL });
  await client.connect();
  try {
    const existing = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      ['hearth_test'],
    );
    if (existing.rows.length === 0) {
      await client.query('CREATE DATABASE hearth_test');
    }
  } finally {
    await client.end();
  }
}
