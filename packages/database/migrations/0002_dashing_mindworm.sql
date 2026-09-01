DO $$ BEGIN
 CREATE TYPE "public"."estado_notificacion_whatsapp" AS ENUM('enviado', 'fallido');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "notificaciones_whatsapp" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reserva_id" uuid NOT NULL,
	"propietario_id" uuid NOT NULL,
	"estado" "estado_notificacion_whatsapp" NOT NULL,
	"proveedor_message_id" text,
	"error_detalle" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "notificaciones_whatsapp" ADD CONSTRAINT "notificaciones_whatsapp_reserva_id_reservas_id_fk" FOREIGN KEY ("reserva_id") REFERENCES "public"."reservas"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "notificaciones_whatsapp" ADD CONSTRAINT "notificaciones_whatsapp_propietario_id_usuarios_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_notificaciones_whatsapp_reserva" ON "notificaciones_whatsapp" USING btree ("reserva_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_notificaciones_whatsapp_estado" ON "notificaciones_whatsapp" USING btree ("estado");