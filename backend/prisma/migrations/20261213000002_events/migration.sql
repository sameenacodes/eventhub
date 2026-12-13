CREATE TABLE "events" (
    "id" SERIAL NOT NULL,
    "event_code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "venue" VARCHAR(150) NOT NULL,
    "category" VARCHAR(50) NOT NULL,
    "event_date" TIMESTAMPTZ(3) NOT NULL,
    "ticket_price" DECIMAL(10,2) NOT NULL,
    "total_seats" INTEGER NOT NULL,
    "available_seats" INTEGER NOT NULL,
    "image_url" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "events_ticket_price_check" CHECK ("ticket_price" >= 0),
    CONSTRAINT "events_total_seats_check" CHECK ("total_seats" >= 1),
    CONSTRAINT "events_available_seats_check" CHECK ("available_seats" >= 0 AND "available_seats" <= "total_seats")
);

CREATE UNIQUE INDEX "events_event_code_key" ON "events"("event_code");
CREATE INDEX "events_event_date_idx" ON "events"("event_date");
CREATE INDEX "events_category_idx" ON "events"("category");
