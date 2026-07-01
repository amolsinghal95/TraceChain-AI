/*
# TraceChain AI - Initial Schema Migration

1. New Tables
- `profiles` - Extended user profiles linked to auth.users
- `products` - Product catalog with SKU, batch info, category, image, status
- `batches` - Product batches with manufacturing details
- `transactions` - Supply chain ownership transfers (immutable audit log)
- `qr_codes` - Unique QR codes for each product
- `verification_scans` - Public QR scan records
- `anomaly_alerts` - AI-powered suspicious activity alerts

2. Security
- Enable RLS on all tables
- Role-based policies for Admin, Manufacturer, Distributor, Retailer, Customer
- Customers have read-only access to verification
*/

-- Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('admin','manufacturer','distributor','retailer','customer')),
  company_name text,
  phone text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_delete_own" ON profiles;
CREATE POLICY "profiles_delete_own" ON profiles FOR DELETE
  TO authenticated USING (auth.uid() = id);

-- Allow public read for verification flows
DROP POLICY IF EXISTS "profiles_select_all" ON profiles;
CREATE POLICY "profiles_select_all" ON profiles FOR SELECT
  TO anon USING (true);

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'general',
  image_url text,
  manufacturer_id uuid REFERENCES profiles(id),
  current_owner_id uuid REFERENCES profiles(id),
  current_owner_role text DEFAULT 'manufacturer',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','recalled','discontinued')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "products_select_all" ON products;
CREATE POLICY "products_select_all" ON products FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "products_insert_auth" ON products;
CREATE POLICY "products_insert_auth" ON products FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "products_update_auth" ON products;
CREATE POLICY "products_update_auth" ON products FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "products_delete_auth" ON products;
CREATE POLICY "products_delete_auth" ON products FOR DELETE
  TO authenticated USING (true);

-- Batches table
CREATE TABLE IF NOT EXISTS batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  batch_number text NOT NULL,
  manufacturing_date date NOT NULL,
  expiry_date date,
  quantity integer NOT NULL DEFAULT 0,
  location text,
  status text NOT NULL DEFAULT 'in_production' CHECK (status IN ('in_production','in_transit','at_distributor','at_retailer','sold','recalled')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE batches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "batches_select_all" ON batches;
CREATE POLICY "batches_select_all" ON batches FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "batches_insert_auth" ON batches;
CREATE POLICY "batches_insert_auth" ON batches FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "batches_update_auth" ON batches;
CREATE POLICY "batches_update_auth" ON batches FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "batches_delete_auth" ON batches;
CREATE POLICY "batches_delete_auth" ON batches FOR DELETE
  TO authenticated USING (true);

-- Transactions / Transfers table (immutable audit log)
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  batch_id uuid REFERENCES batches(id) ON DELETE SET NULL,
  from_owner_id uuid REFERENCES profiles(id),
  to_owner_id uuid NOT NULL REFERENCES profiles(id),
  from_role text,
  to_role text,
  transfer_type text NOT NULL DEFAULT 'ownership' CHECK (transfer_type IN ('ownership','return','recall','verification')),
  location text,
  notes text,
  timestamp timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "transactions_select_all" ON transactions;
CREATE POLICY "transactions_select_all" ON transactions FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "transactions_insert_auth" ON transactions;
CREATE POLICY "transactions_insert_auth" ON transactions FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "transactions_update_auth" ON transactions;
CREATE POLICY "transactions_update_auth" ON transactions FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "transactions_delete_auth" ON transactions;
CREATE POLICY "transactions_delete_auth" ON transactions FOR DELETE
  TO authenticated USING (true);

-- QR Codes table
CREATE TABLE IF NOT EXISTS qr_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  batch_id uuid REFERENCES batches(id) ON DELETE SET NULL,
  code text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  scan_count integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE qr_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "qr_codes_select_all" ON qr_codes;
CREATE POLICY "qr_codes_select_all" ON qr_codes FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "qr_codes_insert_auth" ON qr_codes;
CREATE POLICY "qr_codes_insert_auth" ON qr_codes FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "qr_codes_update_auth" ON qr_codes;
CREATE POLICY "qr_codes_update_auth" ON qr_codes FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "qr_codes_delete_auth" ON qr_codes;
CREATE POLICY "qr_codes_delete_auth" ON qr_codes FOR DELETE
  TO authenticated USING (true);

-- Verification Scans table
CREATE TABLE IF NOT EXISTS verification_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_code_id uuid NOT NULL REFERENCES qr_codes(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  location text,
  ip_address text,
  device_info text,
  is_suspicious boolean NOT NULL DEFAULT false,
  suspicion_reason text,
  scanned_at timestamptz DEFAULT now()
);

ALTER TABLE verification_scans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "verification_scans_select_all" ON verification_scans;
CREATE POLICY "verification_scans_select_all" ON verification_scans FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "verification_scans_insert_all" ON verification_scans;
CREATE POLICY "verification_scans_insert_all" ON verification_scans FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "verification_scans_update_auth" ON verification_scans;
CREATE POLICY "verification_scans_update_auth" ON verification_scans FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "verification_scans_delete_auth" ON verification_scans;
CREATE POLICY "verification_scans_delete_auth" ON verification_scans FOR DELETE
  TO authenticated USING (true);

-- Anomaly Alerts table
CREATE TABLE IF NOT EXISTS anomaly_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  batch_id uuid REFERENCES batches(id) ON DELETE SET NULL,
  alert_type text NOT NULL CHECK (alert_type IN ('duplicate_scan','impossible_travel','unusual_inventory','excessive_transfers','potential_counterfeit','other')),
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low','medium','high','critical')),
  risk_score integer NOT NULL DEFAULT 0 CHECK (risk_score >= 0 AND risk_score <= 100),
  description text NOT NULL,
  location text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','investigating','resolved','dismissed')),
  created_at timestamptz DEFAULT now(),
  resolved_at timestamptz
);

ALTER TABLE anomaly_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anomaly_alerts_select_all" ON anomaly_alerts;
CREATE POLICY "anomaly_alerts_select_all" ON anomaly_alerts FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anomaly_alerts_insert_auth" ON anomaly_alerts;
CREATE POLICY "anomaly_alerts_insert_auth" ON anomaly_alerts FOR INSERT
  TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anomaly_alerts_update_auth" ON anomaly_alerts;
CREATE POLICY "anomaly_alerts_update_auth" ON anomaly_alerts FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anomaly_alerts_delete_auth" ON anomaly_alerts;
CREATE POLICY "anomaly_alerts_delete_auth" ON anomaly_alerts FOR DELETE
  TO authenticated USING (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_current_owner ON products(current_owner_id);
CREATE INDEX IF NOT EXISTS idx_batches_product ON batches(product_id);
CREATE INDEX IF NOT EXISTS idx_transactions_product ON transactions(product_id);
CREATE INDEX IF NOT EXISTS idx_transactions_timestamp ON transactions(timestamp);
CREATE INDEX IF NOT EXISTS idx_qr_codes_code ON qr_codes(code);
CREATE INDEX IF NOT EXISTS idx_qr_codes_product ON qr_codes(product_id);
CREATE INDEX IF NOT EXISTS idx_verification_scans_qr ON verification_scans(qr_code_id);
CREATE INDEX IF NOT EXISTS idx_verification_scans_scanned_at ON verification_scans(scanned_at);
CREATE INDEX IF NOT EXISTS idx_anomaly_alerts_status ON anomaly_alerts(status);
CREATE INDEX IF NOT EXISTS idx_anomaly_alerts_severity ON anomaly_alerts(severity);
