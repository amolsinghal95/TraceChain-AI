import { supabase } from './supabase';
import { Profile } from './supabase';

export async function signUp(email: string, password: string, fullName: string, role: string, companyName?: string) {
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        role,
        company_name: companyName || '',
      },
    },
  });

  if (authError) throw authError;
  if (!authData.user) throw new Error('User creation failed');

  const { error: profileError } = await supabase.from('profiles').insert({
    id: authData.user.id,
    email,
    full_name: fullName,
    role: role as any,
    company_name: companyName || null,
  });

  if (profileError) throw profileError;

  return authData;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) return null;
  return data as Profile | null;
}

export function getRoleHierarchy(role: string): number {
  const hierarchy: Record<string, number> = {
    admin: 5,
    manufacturer: 4,
    distributor: 3,
    retailer: 2,
    customer: 1,
  };
  return hierarchy[role] || 0;
}

export function canAccess(role: string, requiredRole: string): boolean {
  return getRoleHierarchy(role) >= getRoleHierarchy(requiredRole);
}
