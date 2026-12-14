-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'DISPATCHER', 'HOSPITAL', 'AMBULANCE');

-- CreateEnum
CREATE TYPE "HospitalType" AS ENUM ('GOVERNMENT', 'PRIVATE', 'TRUST', 'MEDICAL_COLLEGE', 'TRAUMA_CENTRE', 'CHC');

-- CreateEnum
CREATE TYPE "TraumaLevel" AS ENUM ('LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'NONE');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('VERIFIED', 'NEEDS_RECHECK', 'UNVERIFIED');

-- CreateEnum
CREATE TYPE "SpecialityType" AS ENUM ('ORTHOPAEDIC', 'NEUROSURGERY', 'GENERAL_SURGERY', 'ANAESTHESIA', 'PAEDIATRICS', 'BURNS');

-- CreateEnum
CREATE TYPE "AmbulanceProviderType" AS ENUM ('GOVERNMENT_108_102', 'HOSPITAL_OWNED', 'PRIVATE', 'NGO_TRUST', 'MORTUARY');

-- CreateEnum
CREATE TYPE "AmbulanceCategory" AS ENUM ('ALS', 'BLS', 'NEONATAL', 'PATIENT_TRANSPORT');

-- CreateEnum
CREATE TYPE "AmbulanceAvailability" AS ENUM ('AVAILABLE', 'BUSY', 'OFFLINE');

-- CreateEnum
CREATE TYPE "ContactCategory" AS ENUM ('UNIFIED', 'POLICE', 'FIRE', 'AMBULANCE', 'HIGHWAY', 'TRAUMA', 'BLOOD_BANK', 'POISON', 'DISASTER', 'WOMEN', 'CHILD', 'HEALTH', 'TOURIST');

-- CreateEnum
CREATE TYPE "MedicineCategory" AS ENUM ('SUPPLY', 'OTC', 'HOSPITAL_ONLY');

-- CreateEnum
CREATE TYPE "PrescriptionRequirement" AS ENUM ('YES', 'NO', 'DEPENDS');

-- CreateEnum
CREATE TYPE "MedicalReviewStatus" AS ENUM ('AWAITING_REVIEW', 'APPROVED');

-- CreateEnum
CREATE TYPE "CaseSeverity" AS ENUM ('CRITICAL', 'SERIOUS', 'MINOR');

-- CreateEnum
CREATE TYPE "CaseStatus" AS ENUM ('NEW', 'AMBULANCE_CONTACTED', 'ON_THE_WAY', 'CLOSED');

-- CreateEnum
CREATE TYPE "CaseSourceType" AS ENUM ('DISPATCHER', 'PUBLIC_DEMO');

-- CreateEnum
CREATE TYPE "CaseActionType" AS ENUM ('CREATED', 'CALL_ATTEMPT', 'CALL_CONFIRMED', 'ASSIGNED_AMBULANCE', 'ASSIGNED_HOSPITAL', 'STATUS_CHANGE', 'NOTE', 'AI_SUMMARY');

-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('HOSPITAL', 'AMBULANCE', 'CONTACT', 'MEDICINE');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'RESOLVED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "EditActionType" AS ENUM ('CREATE', 'UPDATE', 'SOFT_DELETE', 'RESTORE', 'VERIFY', 'BULK_IMPORT');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "linked_entity_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hospitals" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "HospitalType" NOT NULL,
    "is_sample" BOOLEAN NOT NULL DEFAULT true,
    "address" TEXT NOT NULL,
    "landmark" TEXT,
    "city" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "phone_main" TEXT NOT NULL,
    "phone_emergency" TEXT,
    "phone_ambulance" TEXT,
    "phone_blood_bank" TEXT,
    "email" TEXT,
    "website" TEXT,
    "open_24x7" BOOLEAN NOT NULL DEFAULT false,
    "opd_timings" TEXT,
    "trauma_level" "TraumaLevel" NOT NULL DEFAULT 'NONE',
    "has_icu" BOOLEAN NOT NULL DEFAULT false,
    "has_ventilator" BOOLEAN NOT NULL DEFAULT false,
    "has_ot" BOOLEAN NOT NULL DEFAULT false,
    "has_ct" BOOLEAN NOT NULL DEFAULT false,
    "has_blood_bank" BOOLEAN NOT NULL DEFAULT false,
    "icu_free" INTEGER,
    "er_free" INTEGER,
    "beds_updated_at" TIMESTAMP(3),
    "accepts_ayushman" BOOLEAN NOT NULL DEFAULT false,
    "accepted_schemes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "has_own_ambulance" BOOLEAN NOT NULL DEFAULT false,
    "own_ambulance_number" TEXT,
    "source" TEXT NOT NULL,
    "source_url" TEXT,
    "verified_by" TEXT,
    "verified_on" TIMESTAMP(3),
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hospitals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hospital_specialities" (
    "id" TEXT NOT NULL,
    "hospital_id" TEXT NOT NULL,
    "speciality" "SpecialityType" NOT NULL,
    "available_24x7" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "hospital_specialities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ambulance_services" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_sample" BOOLEAN NOT NULL DEFAULT true,
    "provider_type" "AmbulanceProviderType" NOT NULL,
    "phone_control" TEXT NOT NULL,
    "phone_driver" TEXT,
    "email" TEXT,
    "website" TEXT,
    "area_covered" TEXT NOT NULL,
    "cities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "base_address" TEXT NOT NULL,
    "base_lat" DOUBLE PRECISION NOT NULL,
    "base_lng" DOUBLE PRECISION NOT NULL,
    "category" "AmbulanceCategory" NOT NULL,
    "equipment" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "charges" TEXT NOT NULL,
    "working_hours" TEXT NOT NULL,
    "open_24x7" BOOLEAN NOT NULL DEFAULT true,
    "availability" "AmbulanceAvailability" NOT NULL DEFAULT 'AVAILABLE',
    "availability_note" TEXT,
    "availability_updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" TEXT NOT NULL,
    "source_url" TEXT,
    "verified_by" TEXT,
    "verified_on" TIMESTAMP(3),
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ambulance_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emergency_contacts" (
    "id" TEXT NOT NULL,
    "organisation" TEXT NOT NULL,
    "is_sample" BOOLEAN NOT NULL DEFAULT true,
    "is_national_helpline" BOOLEAN NOT NULL DEFAULT false,
    "category" "ContactCategory" NOT NULL,
    "phone_primary" TEXT NOT NULL,
    "phone_alt" TEXT,
    "email" TEXT,
    "address" TEXT,
    "area_covered" TEXT NOT NULL,
    "city" TEXT,
    "hours" TEXT NOT NULL,
    "note" TEXT,
    "source" TEXT NOT NULL,
    "source_url" TEXT,
    "verified_by" TEXT,
    "verified_on" TIMESTAMP(3),
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "priority" INTEGER NOT NULL DEFAULT 100,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "emergency_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medicines" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "generic_name" TEXT NOT NULL,
    "category" "MedicineCategory" NOT NULL,
    "purpose" TEXT NOT NULL,
    "when_used" TEXT NOT NULL,
    "prescription_needed" "PrescriptionRequirement" NOT NULL,
    "cautions" TEXT NOT NULL,
    "who_should_avoid" TEXT NOT NULL,
    "where_to_buy" TEXT NOT NULL,
    "reviewed_by" TEXT,
    "reviewed_on" TIMESTAMP(3),
    "review_status" "MedicalReviewStatus" NOT NULL DEFAULT 'AWAITING_REVIEW',
    "source" TEXT NOT NULL,
    "source_url" TEXT,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "medicines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cases" (
    "id" TEXT NOT NULL,
    "case_code" TEXT NOT NULL,
    "tracking_code" TEXT NOT NULL,
    "source_type" "CaseSourceType" NOT NULL DEFAULT 'DISPATCHER',
    "created_by_id" TEXT,
    "assigned_dispatcher_id" TEXT,
    "caller_note" TEXT,
    "location_text" TEXT NOT NULL,
    "city" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "severity" "CaseSeverity" NOT NULL DEFAULT 'SERIOUS',
    "victim_count" INTEGER NOT NULL DEFAULT 1,
    "is_newborn" BOOLEAN NOT NULL DEFAULT false,
    "visible_condition" TEXT,
    "callback_phone" TEXT,
    "status" "CaseStatus" NOT NULL DEFAULT 'NEW',
    "assigned_ambulance_id" TEXT,
    "assigned_hospital_id" TEXT,
    "ai_summary" TEXT,
    "ai_summary_approved" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "closed_at" TIMESTAMP(3),

    CONSTRAINT "cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_actions" (
    "id" TEXT NOT NULL,
    "case_id" TEXT NOT NULL,
    "actor_id" TEXT,
    "action_type" "CaseActionType" NOT NULL,
    "target_type" TEXT,
    "target_id" TEXT,
    "details" TEXT NOT NULL,
    "answered" BOOLEAN,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_logs" (
    "id" TEXT NOT NULL,
    "query_text" TEXT NOT NULL,
    "parsed_filters_json" JSONB,
    "results_count" INTEGER NOT NULL DEFAULT 0,
    "language" TEXT NOT NULL DEFAULT 'en',
    "used_gemini" BOOLEAN NOT NULL DEFAULT false,
    "fallback_reason" TEXT,
    "latency_ms" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" TEXT NOT NULL,
    "entity_type" "EntityType" NOT NULL,
    "entity_id" TEXT NOT NULL,
    "issue" TEXT NOT NULL,
    "details" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolved_by_id" TEXT,
    "resolution_note" TEXT,
    "reported_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "edit_histories" (
    "id" TEXT NOT NULL,
    "entity_type" "EntityType" NOT NULL,
    "entity_id" TEXT NOT NULL,
    "action" "EditActionType" NOT NULL,
    "changed_fields_json" JSONB,
    "previous_values_json" JSONB,
    "new_values_json" JSONB,
    "actor_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "edit_histories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "hospitals_lat_lng_idx" ON "hospitals"("lat", "lng");

-- CreateIndex
CREATE INDEX "hospitals_city_district_idx" ON "hospitals"("city", "district");

-- CreateIndex
CREATE INDEX "hospitals_deleted_at_idx" ON "hospitals"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "hospital_specialities_hospital_id_speciality_key" ON "hospital_specialities"("hospital_id", "speciality");

-- CreateIndex
CREATE INDEX "ambulance_services_base_lat_base_lng_idx" ON "ambulance_services"("base_lat", "base_lng");

-- CreateIndex
CREATE INDEX "ambulance_services_availability_category_idx" ON "ambulance_services"("availability", "category");

-- CreateIndex
CREATE INDEX "ambulance_services_deleted_at_idx" ON "ambulance_services"("deleted_at");

-- CreateIndex
CREATE INDEX "emergency_contacts_category_priority_idx" ON "emergency_contacts"("category", "priority");

-- CreateIndex
CREATE INDEX "emergency_contacts_deleted_at_idx" ON "emergency_contacts"("deleted_at");

-- CreateIndex
CREATE INDEX "medicines_category_idx" ON "medicines"("category");

-- CreateIndex
CREATE INDEX "medicines_deleted_at_idx" ON "medicines"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "cases_case_code_key" ON "cases"("case_code");

-- CreateIndex
CREATE UNIQUE INDEX "cases_tracking_code_key" ON "cases"("tracking_code");

-- CreateIndex
CREATE INDEX "cases_status_severity_idx" ON "cases"("status", "severity");

-- CreateIndex
CREATE INDEX "cases_created_at_idx" ON "cases"("created_at");

-- CreateIndex
CREATE INDEX "case_actions_case_id_created_at_idx" ON "case_actions"("case_id", "created_at");

-- CreateIndex
CREATE INDEX "search_logs_created_at_idx" ON "search_logs"("created_at");

-- CreateIndex
CREATE INDEX "reports_status_entity_type_idx" ON "reports"("status", "entity_type");

-- CreateIndex
CREATE INDEX "edit_histories_entity_type_entity_id_idx" ON "edit_histories"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "edit_histories_created_at_idx" ON "edit_histories"("created_at");

-- AddForeignKey
ALTER TABLE "hospital_specialities" ADD CONSTRAINT "hospital_specialities_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_assigned_dispatcher_id_fkey" FOREIGN KEY ("assigned_dispatcher_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_assigned_ambulance_id_fkey" FOREIGN KEY ("assigned_ambulance_id") REFERENCES "ambulance_services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_assigned_hospital_id_fkey" FOREIGN KEY ("assigned_hospital_id") REFERENCES "hospitals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_actions" ADD CONSTRAINT "case_actions_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_actions" ADD CONSTRAINT "case_actions_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_resolved_by_id_fkey" FOREIGN KEY ("resolved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "edit_histories" ADD CONSTRAINT "edit_histories_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
