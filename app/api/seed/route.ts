import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  const providedSecret = request.headers.get('x-seed-secret') || request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
  const expectedSecret = process.env.SEED_API_KEY;
  const isLocalRequest = request.headers.get('host')?.includes('localhost') || request.headers.get('origin')?.includes('localhost');

  if (process.env.NODE_ENV === 'production' && (!expectedSecret || providedSecret !== expectedSecret)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (process.env.NODE_ENV !== 'production' && !isLocalRequest && (!expectedSecret || providedSecret !== expectedSecret)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Create demo users via auth
    const demoUsers = [
      { email: 'admin@tracechain.ai', password: 'password123', full_name: 'Admin User', role: 'admin', company_name: 'TraceChain AI' },
      { email: 'manufacturer@tracechain.ai', password: 'password123', full_name: 'John Manufacturer', role: 'manufacturer', company_name: 'Acme Manufacturing' },
      { email: 'distributor@tracechain.ai', password: 'password123', full_name: 'Jane Distributor', role: 'distributor', company_name: 'Global Distribution' },
      { email: 'retailer@tracechain.ai', password: 'password123', full_name: 'Bob Retailer', role: 'retailer', company_name: 'SuperMart Stores' },
      { email: 'customer@tracechain.ai', password: 'password123', full_name: 'Alice Customer', role: 'customer', company_name: '' },
    ];

    const userIds: Record<string, string> = {};

    for (const user of demoUsers) {
      const { data: existing } = await supabase.auth.signInWithPassword({ email: user.email, password: user.password });
      if (existing.user) {
        userIds[user.role] = existing.user.id;
        continue;
      }
      const { data, error } = await supabase.auth.signUp({
        email: user.email,
        password: user.password,
        options: { data: { full_name: user.full_name, role: user.role, company_name: user.company_name } },
      });
      if (data.user) {
        userIds[user.role] = data.user.id;
        await supabase.from('profiles').insert({
          id: data.user.id,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          company_name: user.company_name || null,
        });
      }
    }

    // Create demo products
    const products = [
      { sku: 'ELEC-001', name: 'Premium Wireless Headphones', category: 'electronics', manufacturer_id: userIds.manufacturer, current_owner_id: userIds.manufacturer, current_owner_role: 'manufacturer' },
      { sku: 'PHAR-002', name: 'Vitamin D3 Supplements', category: 'pharmaceuticals', manufacturer_id: userIds.manufacturer, current_owner_id: userIds.distributor, current_owner_role: 'distributor' },
      { sku: 'FOOD-003', name: 'Organic Green Tea', category: 'food', manufacturer_id: userIds.manufacturer, current_owner_id: userIds.retailer, current_owner_role: 'retailer' },
      { sku: 'AUTO-004', name: 'High-Performance Brake Pads', category: 'automotive', manufacturer_id: userIds.manufacturer, current_owner_id: userIds.manufacturer, current_owner_role: 'manufacturer' },
      { sku: 'APP-005', name: 'Merino Wool Sweater', category: 'apparel', manufacturer_id: userIds.manufacturer, current_owner_id: userIds.distributor, current_owner_role: 'distributor' },
    ];

    const productIds: string[] = [];
    for (const p of products) {
      const { data } = await supabase.from('products').insert(p).select('id').single();
      if (data) productIds.push(data.id);
    }

    // Create batches
    for (let i = 0; i < productIds.length; i++) {
      await supabase.from('batches').insert({
        product_id: productIds[i],
        batch_number: `BATCH-${2024}${String(i + 1).padStart(3, '0')}`,
        manufacturing_date: new Date(Date.now() - Math.random() * 90 * 86400000).toISOString().split('T')[0],
        quantity: Math.floor(Math.random() * 1000) + 100,
        location: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Miami'][i],
        status: ['in_production', 'in_transit', 'at_distributor', 'at_retailer', 'sold'][i],
      });
    }

    // Create QR codes
    for (const pid of productIds) {
      await supabase.from('qr_codes').insert({
        product_id: pid,
        code: `TC-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        is_active: true,
        scan_count: Math.floor(Math.random() * 20),
      });
    }

    // Create transactions
    const txTypes = ['ownership', 'ownership', 'ownership', 'verification', 'return'];
    for (let i = 0; i < 15; i++) {
      const productId = productIds[Math.floor(Math.random() * productIds.length)];
      const fromRole = ['manufacturer', 'distributor', 'retailer'][Math.floor(Math.random() * 3)];
      const toRole = ['distributor', 'retailer', 'customer'][Math.floor(Math.random() * 3)];
      await supabase.from('transactions').insert({
        product_id: productId,
        from_owner_id: userIds[fromRole] || userIds.manufacturer,
        to_owner_id: userIds[toRole] || userIds.retailer,
        from_role: fromRole,
        to_role: toRole,
        transfer_type: txTypes[Math.floor(Math.random() * txTypes.length)],
        location: ['Warehouse A', 'Distribution Center', 'Store #42', 'Online'][Math.floor(Math.random() * 4)],
        notes: 'Demo transaction',
        timestamp: new Date(Date.now() - Math.random() * 60 * 86400000).toISOString(),
      });
    }

    // Create anomaly alerts
    const alertTypes = ['duplicate_scan', 'impossible_travel', 'unusual_inventory', 'excessive_transfers', 'potential_counterfeit'];
    const severities = ['low', 'medium', 'high', 'critical'];
    for (let i = 0; i < 8; i++) {
      await supabase.from('anomaly_alerts').insert({
        product_id: productIds[Math.floor(Math.random() * productIds.length)],
        alert_type: alertTypes[Math.floor(Math.random() * alertTypes.length)],
        severity: severities[Math.floor(Math.random() * severities.length)],
        risk_score: Math.floor(Math.random() * 100),
        description: `AI detected ${alertTypes[Math.floor(Math.random() * alertTypes.length)].replace(/_/g, ' ')} activity`,
        location: ['New York', 'London', 'Tokyo', 'Berlin'][Math.floor(Math.random() * 4)],
        status: ['open', 'investigating', 'resolved', 'dismissed'][Math.floor(Math.random() * 4)],
      });
    }

    // Create verification scans
    for (let i = 0; i < 20; i++) {
      await supabase.from('verification_scans').insert({
        qr_code_id: (await supabase.from('qr_codes').select('id').limit(1).single()).data?.id,
        product_id: productIds[Math.floor(Math.random() * productIds.length)],
        location: ['New York', 'London', 'Tokyo', 'Berlin', 'Sydney'][Math.floor(Math.random() * 5)],
        is_suspicious: Math.random() > 0.8,
        suspicion_reason: Math.random() > 0.8 ? 'Excessive scans from different locations' : null,
      });
    }

    return NextResponse.json({ success: true, message: 'Demo data seeded successfully' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
