import { supabase } from '../lib/supabase';

export interface ContactData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export async function saveContactMessage(data: ContactData) {
  const { error } = await (supabase.from('contact_messages') as unknown as {
    insert: (d: ContactData) => Promise<{ error: unknown }>;
  }).insert(data);
  if (error) throw error;
}

export async function saveNewsletterSubscriber(email: string) {
  const { error } = await (supabase.from('newsletter_subscribers') as unknown as {
    upsert: (d: { email: string }, opts: { onConflict: string; ignoreDuplicates: boolean }) => Promise<{ error: unknown }>;
  }).upsert({ email }, { onConflict: 'email', ignoreDuplicates: true });
  if (error) throw error;
}
