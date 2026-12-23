-- Activa Row Level Security (RLS) en todas las tablas.
-- Sin políticas, nadie puede leer ni escribir por la Data API de Supabase
-- (PostgREST). Nuestra API sigue funcionando porque se conecta con el rol
-- "postgres", que no está sujeto a RLS.
ALTER TABLE "Categoria" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Equipo" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Mantenimiento" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Usuario" ENABLE ROW LEVEL SECURITY;

