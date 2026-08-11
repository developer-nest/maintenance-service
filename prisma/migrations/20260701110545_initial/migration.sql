-- CreateEnum
CREATE TYPE "ScheduleType" AS ENUM ('TRANSFER', 'VISIT', 'CIRCUIT', 'EXCURSION');

-- CreateEnum
CREATE TYPE "ChangeType" AS ENUM ('PASSENGER_COUNT', 'START_TIME', 'SCHEDULE', 'VEHICLE', 'DRIVER');

-- CreateTable
CREATE TABLE "transport_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "group_code" TEXT NOT NULL,
    "origin_country" TEXT NOT NULL,
    "passenger_count" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "start_time" TIME NOT NULL,
    "schedule_type" "ScheduleType" NOT NULL,
    "schedule_description" TEXT,
    "delay_time" DOUBLE PRECISION,
    "km_to_travel" DOUBLE PRECISION,
    "pickup_location" TEXT,

    CONSTRAINT "transport_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "route_sheets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "date" DATE NOT NULL,
    "km_start" DOUBLE PRECISION NOT NULL,
    "km_end" DOUBLE PRECISION,
    "start_time" TIME NOT NULL,
    "end_time" TIME,
    "driver_id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "copilot_id" UUID,
    "request_id" UUID NOT NULL,

    CONSTRAINT "route_sheets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "change_type" "ChangeType" NOT NULL,
    "new_value" TEXT NOT NULL,
    "vehicle_id" UUID,
    "driver_id" UUID,
    "request_id" UUID NOT NULL,

    CONSTRAINT "modifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transfers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "date" DATE NOT NULL,
    "passenger_count" INTEGER,
    "vehicle_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,

    CONSTRAINT "transfers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "transport_requests_date_idx" ON "transport_requests"("date");

-- CreateIndex
CREATE INDEX "transport_requests_group_code_idx" ON "transport_requests"("group_code");

-- CreateIndex
CREATE INDEX "transport_requests_schedule_type_idx" ON "transport_requests"("schedule_type");

-- CreateIndex
CREATE INDEX "route_sheets_date_idx" ON "route_sheets"("date");

-- CreateIndex
CREATE INDEX "route_sheets_driver_id_idx" ON "route_sheets"("driver_id");

-- CreateIndex
CREATE INDEX "route_sheets_vehicle_id_idx" ON "route_sheets"("vehicle_id");

-- CreateIndex
CREATE INDEX "route_sheets_request_id_idx" ON "route_sheets"("request_id");

-- CreateIndex
CREATE INDEX "route_sheets_copilot_id_idx" ON "route_sheets"("copilot_id");

-- CreateIndex
CREATE INDEX "modifications_request_id_idx" ON "modifications"("request_id");

-- CreateIndex
CREATE INDEX "modifications_change_type_idx" ON "modifications"("change_type");

-- CreateIndex
CREATE INDEX "transfers_date_idx" ON "transfers"("date");

-- CreateIndex
CREATE INDEX "transfers_request_id_idx" ON "transfers"("request_id");

-- CreateIndex
CREATE UNIQUE INDEX "transfers_request_id_vehicle_id_date_key" ON "transfers"("request_id", "vehicle_id", "date");

-- AddForeignKey
ALTER TABLE "route_sheets" ADD CONSTRAINT "route_sheets_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "transport_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modifications" ADD CONSTRAINT "modifications_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "transport_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "transport_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
