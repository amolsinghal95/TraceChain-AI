'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import { Sidebar } from '@/components/sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase, Product, Transaction, AnomalyAlert, VerificationScan } from '@/lib/supabase';
import { useAuth } from '@/hooks/use-auth';
import {
  Package,
  Boxes,
  ArrowRightLeft,
  ScanLine,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

type Stats = {
  totalProducts: number;
  activeBatches: number;
  transfersCompleted: number;
  verificationScans: number;
  suspiciousAlerts: number;
  productsTrend: number;
  scansTrend: number;
};

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}

function DashboardContent() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [recentAlerts, setRecentAlerts] = useState<AnomalyAlert[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    setLoading(true);
    try {
      const { data: products } = await supabase.from('products').select('id', { count: 'exact' });
      const { data: batches } = await supabase.from('batches').select('id').neq('status', 'sold');
      const { data: transactions } = await supabase.from('transactions').select('id', { count: 'exact' });
      const { data: scans } = await supabase.from('verification_scans').select('id', { count: 'exact' });
      const { data: alerts } = await supabase.from('anomaly_alerts').select('*').eq('status', 'open').order('created_at', { ascending: false }).limit(5);
      const { data: recentTx } = await supabase.from('transactions').select('*, products(name), profiles!transactions_to_owner_id_fkey(full_name)').order('timestamp', { ascending: false }).limit(5);

      // Generate mock chart data for last 7 days
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const mockChart = days.map((day) => ({
        day,
        scans: Math.floor(Math.random() * 200) + 50,
        transfers: Math.floor(Math.random() * 50) + 10,
      }));

      setStats({
        totalProducts: products?.length || 0,
        activeBatches: batches?.length || 0,
        transfersCompleted: transactions?.length || 0,
        verificationScans: scans?.length || 0,
        suspiciousAlerts: alerts?.length || 0,
        productsTrend: 12,
        scansTrend: 8,
      });
      setRecentAlerts(alerts || []);
      setRecentTransactions((recentTx as any) || []);
      setChartData(mockChart);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 ml-0 p-4 md:ml-64 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              Welcome back, {profile?.full_name || profile?.email}
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Products"
              value={stats?.totalProducts ?? 0}
              icon={Package}
              trend={stats?.productsTrend}
              loading={loading}
            />
            <StatCard
              title="Active Batches"
              value={stats?.activeBatches ?? 0}
              icon={Boxes}
              loading={loading}
            />
            <StatCard
              title="Transfers Completed"
              value={stats?.transfersCompleted ?? 0}
              icon={ArrowRightLeft}
              loading={loading}
            />
            <StatCard
              title="Verification Scans"
              value={stats?.verificationScans ?? 0}
              icon={ScanLine}
              trend={stats?.scansTrend}
              loading={loading}
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Verification Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorScans" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="scans"
                        stroke="hsl(var(--primary))"
                        fillOpacity={1}
                        fill="url(#colorScans)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Supply Chain Transfers</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                        }}
                      />
                      <Bar dataKey="transfers" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Bottom Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Recent Transactions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))
                ) : recentTransactions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No recent transactions</p>
                ) : (
                  recentTransactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                      <div>
                        <p className="text-sm font-medium">{(tx as any).products?.name || 'Product'}</p>
                        <p className="text-xs text-muted-foreground">{tx.transfer_type} transfer</p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(tx.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>AI Anomaly Alerts</CardTitle>
                {stats && stats.suspiciousAlerts > 0 && (
                  <span className="flex items-center gap-1 text-xs font-medium text-destructive">
                    <AlertTriangle className="w-3 h-3" />
                    {stats.suspiciousAlerts} open
                  </span>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))
                ) : recentAlerts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No active alerts</p>
                ) : (
                  recentAlerts.map((alert) => (
                    <div key={alert.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${alert.severity === 'critical' ? 'bg-destructive' : alert.severity === 'high' ? 'bg-orange-500' : 'bg-yellow-500'}`} />
                        <div>
                          <p className="text-sm font-medium">{alert.alert_type.replace(/_/g, ' ')}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-[200px]">{alert.description}</p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">{alert.risk_score}%</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  loading,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  trend?: number;
  loading: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold">{value.toLocaleString()}</span>
                {trend !== undefined && (
                  <span className={`flex items-center text-xs font-medium ${trend >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                    {trend >= 0 ? <TrendingUp className="w-3 h-3 mr-0.5" /> : <TrendingDown className="w-3 h-3 mr-0.5" />}
                    {Math.abs(trend)}%
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="w-5 h-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
