import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.');
}

console.log("SUPABASE URL =", supabaseUrl);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'manufacturer' | 'distributor' | 'retailer' | 'customer';
  company_name: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
};

export type Product = {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category: string;
  image_url: string | null;
  manufacturer_id: string | null;
  current_owner_id: string | null;
  current_owner_role: string;
  status: string;
  created_at: string;
  updated_at: string;
};

export type Batch = {
  id: string;
  product_id: string;
  batch_number: string;
  manufacturing_date: string;
  expiry_date: string | null;
  quantity: number;
  location: string | null;
  status: string;
  created_at: string;
};

export type Transaction = {
  id: string;
  product_id: string;
  batch_id: string | null;
  from_owner_id: string | null;
  to_owner_id: string;
  from_role: string | null;
  to_role: string | null;
  transfer_type: string;
  location: string | null;
  notes: string | null;
  timestamp: string;
  created_at: string;
};

export type QrCode = {
  id: string;
  product_id: string;
  batch_id: string | null;
  code: string;
  is_active: boolean;
  scan_count: number;
  created_at: string;
};

export type VerificationScan = {
  id: string;
  qr_code_id: string;
  product_id: string;
  location: string | null;
  ip_address: string | null;
  device_info: string | null;
  is_suspicious: boolean;
  suspicion_reason: string | null;
  scanned_at: string;
};

export type AnomalyAlert = {
  id: string;
  product_id: string | null;
  batch_id: string | null;
  alert_type: string;
  severity: string;
  risk_score: number;
  description: string;
  location: string | null;
  status: string;
  created_at: string;
  resolved_at: string | null;
};
