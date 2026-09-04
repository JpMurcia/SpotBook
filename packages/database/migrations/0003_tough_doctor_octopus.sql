CREATE TABLE IF NOT EXISTS "visitas_enlace_publico" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"local_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reservas" ADD COLUMN "origen_visita_id" uuid;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "visitas_enlace_publico" ADD CONSTRAINT "visitas_enlace_publico_local_id_locales_id_fk" FOREIGN KEY ("local_id") REFERENCES "public"."locales"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_visitas_enlace_publico_local_id" ON "visitas_enlace_publico" USING btree ("local_id");--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "reservas" ADD CONSTRAINT "reservas_origen_visita_id_visitas_enlace_publico_id_fk" FOREIGN KEY ("origen_visita_id") REFERENCES "public"."visitas_enlace_publico"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
