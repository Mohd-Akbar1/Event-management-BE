import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1765375000000 implements MigrationInterface {
  name = 'InitialSchema1765375000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(
      `CREATE TYPE "public"."events_mode_enum" AS ENUM('offline', 'online', 'hybrid')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."events_status_enum" AS ENUM('draft', 'published', 'closed', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."landing_page_sections_type_enum" AS ENUM('hero', 'about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."form_fields_type_enum" AS ENUM('short_text', 'long_text', 'email', 'phone', 'number', 'dropdown', 'radio', 'checkbox', 'date')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."registrations_status_enum" AS ENUM('confirmed', 'cancelled')`,
    );

    await queryRunner.query(`
      CREATE TABLE "organizations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(150) NOT NULL,
        "email" character varying(180) NOT NULL,
        "phone" character varying(30) NOT NULL,
        "passwordHash" character varying(255) NOT NULL,
        "logoUrl" text,
        "description" text NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_organizations_email" UNIQUE ("email"),
        CONSTRAINT "PK_organizations_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_organizations_email" ON "organizations" ("email")`,
    );

    await queryRunner.query(`
      CREATE TABLE "events" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "organizationId" uuid NOT NULL,
        "slug" character varying(180) NOT NULL,
        "name" character varying(200) NOT NULL,
        "description" text NOT NULL,
        "category" character varying(60) NOT NULL,
        "date" date NOT NULL,
        "startTime" character varying(10) NOT NULL,
        "endTime" character varying(10) NOT NULL,
        "mode" "public"."events_mode_enum" NOT NULL DEFAULT 'offline',
        "venue" character varying(255) NOT NULL,
        "meetingLink" text,
        "organizerName" character varying(150) NOT NULL,
        "contactEmail" character varying(180) NOT NULL,
        "contactPhone" character varying(30) NOT NULL,
        "bannerUrl" text,
        "logoUrl" text,
        "status" "public"."events_status_enum" NOT NULL DEFAULT 'draft',
        "maxRegistrations" integer NOT NULL DEFAULT 200,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_events_slug" UNIQUE ("slug"),
        CONSTRAINT "PK_events_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_events_organization" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_events_organization_id" ON "events" ("organizationId")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_events_slug" ON "events" ("slug")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_events_status" ON "events" ("status")`,
    );

    await queryRunner.query(`
      CREATE TABLE "landing_pages" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "eventId" uuid NOT NULL,
        "template" character varying(60) NOT NULL DEFAULT 'modern-tech',
        "primaryColor" character varying(20) NOT NULL DEFAULT '#6758E8',
        "fontFamily" character varying(60) NOT NULL DEFAULT 'Plus Jakarta Sans',
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_landing_pages_event_id" UNIQUE ("eventId"),
        CONSTRAINT "PK_landing_pages_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_landing_pages_event" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "landing_page_sections" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "landingPageId" uuid NOT NULL,
        "type" "public"."landing_page_sections_type_enum" NOT NULL,
        "title" character varying(200) NOT NULL,
        "subtitle" character varying(200),
        "description" text,
        "enabled" boolean NOT NULL DEFAULT true,
        "displayOrder" integer NOT NULL DEFAULT 0,
        "contentJson" jsonb NOT NULL DEFAULT '{}',
        "styleJson" jsonb NOT NULL DEFAULT '{}',
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_landing_page_sections_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_landing_page_sections_landing_page" FOREIGN KEY ("landingPageId") REFERENCES "landing_pages"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_landing_page_sections_landing_page_id" ON "landing_page_sections" ("landingPageId")`,
    );

    await queryRunner.query(`
      CREATE TABLE "registration_forms" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "eventId" uuid NOT NULL,
        "title" character varying(200) NOT NULL DEFAULT 'Participant Registration',
        "description" text,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_registration_forms_event_id" UNIQUE ("eventId"),
        CONSTRAINT "PK_registration_forms_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_registration_forms_event" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "form_fields" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "registrationFormId" uuid NOT NULL,
        "type" "public"."form_fields_type_enum" NOT NULL,
        "label" character varying(150) NOT NULL,
        "name" character varying(120) NOT NULL,
        "placeholder" character varying(200),
        "required" boolean NOT NULL DEFAULT false,
        "optionsJson" jsonb,
        "displayOrder" integer NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_form_fields_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_form_fields_registration_form" FOREIGN KEY ("registrationFormId") REFERENCES "registration_forms"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_form_fields_registration_form_id" ON "form_fields" ("registrationFormId")`,
    );

    await queryRunner.query(`
      CREATE TABLE "ticket_categories" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "eventId" uuid NOT NULL,
        "name" character varying(120) NOT NULL,
        "description" text,
        "quantity" integer NOT NULL,
        "registeredCount" integer NOT NULL DEFAULT 0,
        "registrationStartDate" date,
        "registrationEndDate" date,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_ticket_categories_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ticket_categories_event" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_ticket_categories_event_id" ON "ticket_categories" ("eventId")`,
    );

    await queryRunner.query(`
      CREATE TABLE "registrations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "registrationCode" character varying(30) NOT NULL,
        "eventId" uuid NOT NULL,
        "ticketCategoryId" uuid NOT NULL,
        "ticketCategoryName" character varying(120) NOT NULL,
        "participantName" character varying(150) NOT NULL,
        "participantEmail" character varying(180) NOT NULL,
        "participantPhone" character varying(30) NOT NULL,
        "status" "public"."registrations_status_enum" NOT NULL DEFAULT 'confirmed',
        "registeredAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_registrations_code" UNIQUE ("registrationCode"),
        CONSTRAINT "PK_registrations_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_registrations_event" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_registrations_ticket_category" FOREIGN KEY ("ticketCategoryId") REFERENCES "ticket_categories"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_registrations_code" ON "registrations" ("registrationCode")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_registrations_event_id" ON "registrations" ("eventId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_registrations_ticket_category_id" ON "registrations" ("ticketCategoryId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_registrations_event_email" ON "registrations" ("eventId", "participantEmail")`,
    );

    await queryRunner.query(`
      CREATE TABLE "registration_answers" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "registrationId" uuid NOT NULL,
        "formFieldId" uuid,
        "fieldName" character varying(120) NOT NULL,
        "fieldLabel" character varying(150) NOT NULL,
        "valueJson" jsonb NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_registration_answers_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_registration_answers_registration" FOREIGN KEY ("registrationId") REFERENCES "registrations"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_registration_answers_form_field" FOREIGN KEY ("formFieldId") REFERENCES "form_fields"("id") ON DELETE SET NULL
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_registration_answers_registration_id" ON "registration_answers" ("registrationId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_registration_answers_registration_id"`,
    );
    await queryRunner.query(`DROP TABLE "registration_answers"`);

    await queryRunner.query(
      `DROP INDEX "public"."IDX_registrations_event_email"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_registrations_ticket_category_id"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_registrations_event_id"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_registrations_code"`);
    await queryRunner.query(`DROP TABLE "registrations"`);

    await queryRunner.query(
      `DROP INDEX "public"."IDX_ticket_categories_event_id"`,
    );
    await queryRunner.query(`DROP TABLE "ticket_categories"`);

    await queryRunner.query(
      `DROP INDEX "public"."IDX_form_fields_registration_form_id"`,
    );
    await queryRunner.query(`DROP TABLE "form_fields"`);

    await queryRunner.query(`DROP TABLE "registration_forms"`);

    await queryRunner.query(
      `DROP INDEX "public"."IDX_landing_page_sections_landing_page_id"`,
    );
    await queryRunner.query(`DROP TABLE "landing_page_sections"`);

    await queryRunner.query(`DROP TABLE "landing_pages"`);

    await queryRunner.query(`DROP INDEX "public"."IDX_events_status"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_events_slug"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_events_organization_id"`);
    await queryRunner.query(`DROP TABLE "events"`);

    await queryRunner.query(`DROP INDEX "public"."IDX_organizations_email"`);
    await queryRunner.query(`DROP TABLE "organizations"`);

    await queryRunner.query(`DROP TYPE "public"."registrations_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."form_fields_type_enum"`);
    await queryRunner.query(
      `DROP TYPE "public"."landing_page_sections_type_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."events_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."events_mode_enum"`);
  }
}
