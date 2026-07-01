'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import { Sidebar } from '@/components/sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase, AnomalyAlert } from '@/lib/supabase';
import { toast } from 'sonner';
import { ShieldAlert, AlertTriangle, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

export default function AiAlertsPage() {
  return (
    <ProtectedRoute>
      <AiAlertsContent />
    </ProtectedRoute>
  );
}

function AiAlertsContent() {
  const [alerts, setAlerts] = useState<AnomalyAlert[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    fetchAlerts();
  }, []);

  async function fetchAlerts() {
    setLoading(true);
    const { data, error } = await supabase
      .from('anomaly_alerts')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error) setAlerts(data || []);
    setLoading(false);
  }

  async function updateStatus(alertId: string, status: string) {
    setUpdating(alertId);
    const { error } = await supabase
      .from('anomaly_alerts')
      .update({ status, resolved_at: status === 'resolved' ? new Date().toISOString() : null })
      .eq('id', alertId);

    if (error) {
      toast.error('Failed to update alert');
    } else {
      toast.success('Alert updated');
      setAlerts(alerts.map((a) => (a.id === alertId ? { ...a, status } : a)));
    }
    setUpdating(null);
  }

  const filtered = filter === 'all' ? alerts : alerts.filter((a) => a.status === filter);

  const severityConfig: Record<string, { color: string; icon: React.ElementType }> = {
    critical: { color: 'bg-red-500', icon: AlertTriangle },
    high: { color: 'bg-orange-500', icon: AlertCircle },
    medium: { color: 'bg-yellow-500', icon: AlertCircle },
    low: { color: 'bg-blue-500', icon: CheckCircle2 },
  };

  const stats = {
    total: alerts.length,
    open: alerts.filter((a) => a.status === 'open').length,
    investigating: alerts.filter((a) => a.status === 'investigating').length,
    resolved: alerts.filter((a) => a.status === 'resolved').length,
    avgRisk: alerts.length ? Math.round(alerts.reduce((s, a) => s + a.risk_score, 0) / alerts.length) : 0,
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 ml-0 p-4 md:ml-64 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">AI Anomaly Detection</h1>
            <p className="text-muted-foreground mt-1">AI-powered detection of suspicious supply chain activity</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <StatCard label="Total Alerts" value={stats.total} />
            <StatCard label="Open" value={stats.open} color="text-red-500" />
            <StatCard label="Investigating" value={stats.investigating} color="text-amber-500" />
            <StatCard label="Resolved" value={stats.resolved} color="text-emerald-500" />
            <StatCard label="Avg Risk Score" value={`${stats.avgRisk}%`} />
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle>Anomaly Alerts</CardTitle>
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="investigating">Investigating</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="dismissed">Dismissed</SelectItem>
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-24 bg-muted rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12">
                  <ShieldAlert className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No alerts found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filtered.map((alert) => {
                    const sev = severityConfig[alert.severity] || severityConfig.medium;
                    const Icon = sev.icon;
                    return (
                      <div
                        key={alert.id}
                        className="p-4 rounded-lg border border-border hover:bg-muted/30 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                              <div className={`w-3 h-3 rounded-full ${sev.color}`} />
                              <span className="font-medium">{alert.alert_type.replace(/_/g, ' ')}</span>
                              <Badge variant={alert.status === 'open' ? 'destructive' : alert.status === 'resolved' ? 'default' : 'secondary'}>
                                {alert.status}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{alert.description}</p>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span>Risk Score: <strong>{alert.risk_score}%</strong></span>
                              {alert.location && <span>Location: {alert.location}</span>}
                              <span>{new Date(alert.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {alert.status === 'open' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateStatus(alert.id, 'investigating')}
                                disabled={updating === alert.id}
                              >
                                {updating === alert.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Investigate'}
                              </Button>
                            )}
                            {(alert.status === 'open' || alert.status === 'investigating') && (
                              <Button
                                size="sm"
                                onClick={() => updateStatus(alert.id, 'resolved')}
                                disabled={updating === alert.id}
                              >
                                {updating === alert.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Resolve'}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        <p className={`text-2xl font-bold ${color || ''}`}>{value}</p>
      </CardContent>
    </Card>
  );
}
