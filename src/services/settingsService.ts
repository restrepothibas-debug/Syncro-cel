import { supabase } from '../lib/supabase';
import type { Settings } from '../types/database';

export const settingsService = {
  async getSettings() {
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async updateSettings(settings: Omit<Settings, 'id' | 'creado_en'>) {
    const current = await this.getSettings();

    if (current) {
      const { data, error } = await supabase
        .from('settings')
        .update(settings)
        .eq('id', current.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    } else {
      const { data, error } = await supabase
        .from('settings')
        .insert([settings])
        .select()
        .single();
      if (error) throw error;
      return data;
    }
  }
};
