'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import { Sidebar } from '@/components/sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/lib/supabase';
import { Skeleton } from '@/components/ui/skeleton';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts';

export default function AnalyticsPage() {
  return (
    <ProtectedRoute>
      <AnalyticsContent />
    </ProtectedRoute>
  );
}

function AnalyticsContent() {
  const [loading, setLoading] = useState(true);
  const [productByCategory, setProductByCategory] = useState<any[]>([]);
  const [transferTrend, setTransferTrend] = useState<any[]>([]);
  const [verificationTrend, setVerificationTrend] = useState<any[]>([]);
  const [roleDistribution, setRoleDistribution] = useState<any[]>([]);
  const [alertSeverity, setAlertSeverity] = useState<any[]>([]);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  async function fetchAnalytics() {
    setLoading(true);
    try {
      const [{ data: products }, { data: transactions }, { data: scans }, { data: profiles }, { data: alerts }] = await Promise.all([
        supabase.from('products').select('category'),
        supabase.from('transactions').select('transfer_type, timestamp'),
        supabase.from('verification_scans').select('scanned_at'),
        supabase.from('profiles').select('role'),
        supabase.from('anomaly_alerts').select('severity'),
      ]);

      // Category distribution
      const catMap: Record<string, number> = {};
      (products || []).forEach((p) => {
        catMap[p.category] = (catMap[p.category] || 0) + 1;
      });
      setProductByCategory(Object.entries(catMap).map(([name, value]) => ({ name, value })));

      // Transfer trend (mock last 7 days)
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      setTransferTrend(days.map((day) => ({ day, count: Math.floor(Math.random() * 30) + 5 })));

      // Verification trend
      setVerificationTrend(days.map((day) => ({ day, scans: Math.floor(Math.random() * 150) + 20 })));

      // Role distribution
      const roleMap: Record<string, number> = {};
      (profiles || []).forEach((p) => {
        roleMap[p.role] = (roleMap[p.role] || 0) + 1;
      });
      setRoleDistribution(Object.entries(roleMap).map(([name, value]) => ({ name, value })));

      // Alert severity
      const sevMap: Record<string, number> = {};
      (alerts || []).forEach((a) => {
        sevMap[a.severity] = (sevMap[a.severity] || 0) + 1;
      });
      setAlertSeverity(Object.entries(sevMap).map(([name, value]) => ({ name, value })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 ml-0 p-4 md:ml-64 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
            <p className="text-muted-foreground mt-1">Supply chain performance and verification insights</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle>Products by Category</CardTitle></CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-[300px] w-full" /> : (
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={productByCategory} cx="50%" cy="50%" outerRadius={100} dataKey="value" label>
                          {productByCategory.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Transfer Activity (7 Days)</CardTitle></CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-[300px] w-full" /> : (
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={transferTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                        <Bar dataKey="count" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Verification Scans (7 Days)</CardTitle></CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-[300px] w-full" /> : (
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={verificationTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                        <Line type="monotone" dataKey="scans" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>User Role Distribution</CardTitle></CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-[300px] w-full" /> : (
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={roleDistribution} cx="50%" cy="50%" outerRadius={100} dataKey="value" label>
                          {roleDistribution.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Anomaly Alert Severity</CardTitle></CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-[250px] w-full" /> : (
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={alertSeverity}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                      <Bar dataKey="value" fill="hsl(var(--chart-5))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
