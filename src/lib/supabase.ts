import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://qqbeakcxdkjfuupjdgiw.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFxYmVha2N4ZGtqZnV1cGpkZ2l3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1NTgzNzYsImV4cCI6MjEwOTEzNDM3Nn0.nf2Z55R8tQtVgz-fd0qWJ-_aBPk228WON_qvJHiJick';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/**
 * Sube una imagen al bucket de Supabase Storage ('productos')
 * y retorna la URL pública para almacenarla en 'imagen_producto'.
 */
export async function uploadProductImage(file: File): Promise<{ url: string | null; error: Error | null }> {
  try {
    const fileExt = file.name.split('.').pop() || 'jpg';
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
    const filePath = `items/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('productos')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.warn('Storage upload notice:', uploadError.message);
      // Fallback: si el bucket aún no existe o RLS de storage está pendiente de crear en el proyecto,
      // creamos un data URL local para que el usuario pueda visualizar la foto de inmediato en la app
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve({ url: reader.result as string, error: null });
        };
        reader.onerror = () => {
          resolve({ url: null, error: new Error('Error al leer el archivo de imagen') });
        };
        reader.readAsDataURL(file);
      });
    }

    const { data } = supabase.storage.from('productos').getPublicUrl(filePath);
    return { url: data.publicUrl, error: null };
  } catch (err: any) {
    console.error('Error subiendo imagen a Supabase Storage:', err);
    return { url: null, error: err };
  }
}
