import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1765689600000 implements MigrationInterface {
  name = 'Init1765689600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" character varying(320) NOT NULL,
        "password_hash" character varying(255) NOT NULL,
        "role" character varying(32) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "CHK_users_role" CHECK ("role" IN ('admin', 'content_manager', 'user'))
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "entries" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "type" character varying(64) NOT NULL,
        "title" character varying(200) NOT NULL,
        "slug" character varying(160) NOT NULL,
        "body" text NOT NULL DEFAULT '',
        "status" character varying(16) NOT NULL,
        "owner_id" uuid NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "published_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_entries_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_entries_owner" FOREIGN KEY ("owner_id") REFERENCES "users" ("id") ON DELETE RESTRICT,
        CONSTRAINT "CHK_entries_status" CHECK ("status" IN ('draft', 'published')),
        CONSTRAINT "UQ_entries_type_slug" UNIQUE ("type", "slug")
      )
    `);
    await queryRunner.query(
      'CREATE INDEX "IDX_entries_status" ON "entries" ("status")',
    );
    await queryRunner.query(
      'CREATE INDEX "IDX_entries_owner" ON "entries" ("owner_id")',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "entries"');
    await queryRunner.query('DROP TABLE "users"');
  }
}
