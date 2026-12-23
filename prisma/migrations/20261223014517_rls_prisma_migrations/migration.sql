-- Prisma guarda en "_prisma_migrations" el historial de migraciones. Está en el
-- esquema public, así que Supabase la expone por la Data API y también necesita RLS.
-- Sin políticas queda cerrada; Prisma sigue funcionando porque usa el rol "postgres".
-- La comprobación evita un error cuando Prisma aplica las migraciones en su base
-- temporal, donde esta tabla todavía puede no existir.
DO $$
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    ALTER TABLE public._prisma_migrations ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

