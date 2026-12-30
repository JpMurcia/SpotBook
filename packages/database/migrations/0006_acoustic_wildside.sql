DO $$ BEGIN
 CREATE TYPE "public"."superficie_cancha" AS ENUM('sintetica', 'cesped', 'madera', 'arena');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
ALTER TABLE "canchas" ADD COLUMN "nombre" varchar(60);--> statement-breakpoint
ALTER TABLE "canchas" ADD COLUMN "superficie" "superficie_cancha";--> statement-breakpoint
ALTER TABLE "canchas" ADD COLUMN "dimensiones" varchar(40);