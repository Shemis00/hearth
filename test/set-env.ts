import 'reflect-metadata';
import {
  TEST_ADMIN_EMAIL,
  TEST_ADMIN_PASSWORD,
  TEST_DATABASE_URL,
} from './constants';

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.JWT_SECRET = 'test-jwt-secret-value';
process.env.JWT_EXPIRES_IN = '1h';
process.env.SEED_ADMIN_EMAIL = TEST_ADMIN_EMAIL;
process.env.SEED_ADMIN_PASSWORD = TEST_ADMIN_PASSWORD;
process.env.BCRYPT_ROUNDS = '4';
