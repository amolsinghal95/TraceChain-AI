'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import { Sidebar } from '@/components/sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase, Transaction } from '@/lib/supabase';
import { Search, History, ArrowRightLeft, MapPin, Calendar } from 'lucide-react';

export default function TransactionsPage() {
  return (
    <ProtectedRoute>
      <TransactionsContent />
    </ProtectedRoute>
  );
}

function TransactionsContent() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
  }, []);

  async function fetchTransactions() {
    setLoading(true);
    const { data, error } = await supabase
      .from('transactions')
      .select('*, products(name, sku), from_profile:profiles!transactions_from_owner_id_fkey(full_name, role), to_profile:profiles!transactions_to_owner_id_fkey(full_name, role)')
      .order('timestamp', { ascending: false });

    if (!error) {
      setTransactions(data || []);
    }
    setLoading(false);
  }

  const filtered = transactions.filter((tx) => {
    const matchesSearch =
      (tx.products?.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (tx.products?.sku || '').toLowerCase().includes(search.toLowerCase()) ||
      (tx.notes || '').toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || tx.transfer_type === filterType;
    return matchesSearch && matchesType;
  });

  const typeColors: Record<string, string> = {
    ownership: 'bg-blue-500',
    return: 'bg-amber-500',
    recall: 'bg-red-500',
    verification: 'bg-emerald-500',
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 ml-0 p-4 md:ml-64 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Transaction History</h1>
            <p className="text-muted-foreground mt-1">Immutable audit log of all supply chain events</p>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search transactions..."
                    className="pl-9"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="ownership">Ownership</SelectItem>
                    <SelectItem value="return">Return</SelectItem>
                    <SelectItem value="recall">Recall</SelectItem>
                    <SelectItem value="verification">Verification</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12">
                  <History className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No transactions found</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filtered.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-lg border border-border hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${typeColors[tx.transfer_type] || 'bg-slate-500'} bg-opacity-10`}>
                          <ArrowRightLeft className="w-5 h-5 text-foreground" />
                        </div>
                        <div>
                          <p className="text-sm font-medium capitalize">{tx.transfer_type}</p>
                          <p className="text-xs text-muted-foreground font-mono">{tx.products?.sku || 'N/A'}</p>
                        </div>
                      </div>

                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                        <div>
                          <p className="text-xs text-muted-foreground">Product</p>
                          <p className="font-medium">{tx.products?.name || 'Unknown'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">From</p>
                          <p>{tx.from_profile?.full_name || 'Origin'} <span className="text-muted-foreground">({tx.from_role || '-'})</span></p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">To</p>
                          <p>{tx.to_profile?.full_name || 'Unknown'} <span className="text-muted-foreground">({tx.to_role || '-'})</span></p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-muted-foreground min-w-[180px]">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(tx.timestamp).toLocaleDateString()}
                        </div>
                        {tx.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {tx.location}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
