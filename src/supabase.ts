import { createClient } from '@supabase/supabase-js';
export const sb = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
export async function subirFoto(file: File) {
  const { data } = await sb.auth.getUser();
  const ruta = `${data.user!.id}/${Date.now()}-${file.name.replace(/[^\w.]/g, '_')}`;
  const { error } = await sb.storage.from('fotos').upload(ruta, file);
  if (error) throw error;
  return ruta;
}
