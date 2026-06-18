import { supabase } from '../lib/supabase';

export const storageService = {
  async uploadSignature(ticketId: string, base64Image: string) {
    // Convertir base64 a Blob
    const response = await fetch(base64Image);
    const blob = await response.blob();
    
    const fileName = `${ticketId}_signature.png`;
    const filePath = `signatures/${fileName}`;

    const { error } = await supabase.storage
      .from('signatures')
      .upload(filePath, blob, {
        contentType: 'image/png',
        upsert: true
      });

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from('signatures')
      .getPublicUrl(filePath);

    return publicUrl;
  }
};
