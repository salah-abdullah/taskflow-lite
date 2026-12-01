import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTaskflowTables1732660000000 implements MigrationInterface {
  name = 'CreateTaskflowTables1732660000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "users" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" varchar(100) NOT NULL,
        "email" varchar(150) NOT NULL UNIQUE,
        "password_hash" varchar(255) NOT NULL,
        "role" varchar(20) NOT NULL DEFAULT 'USER'
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "projects" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" varchar(120) NOT NULL,
        "description" text,
        "owner_id" bigint NOT NULL REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "tasks" (
        "id" BIGSERIAL PRIMARY KEY,
        "title" varchar(150) NOT NULL,
        "description" text,
        "status" varchar(20) NOT NULL DEFAULT 'TODO',
        "priority" varchar(20) NOT NULL DEFAULT 'MEDIUM',
        "project_id" bigint NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "tasks"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "projects"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
  }
}
