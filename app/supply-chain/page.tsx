'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import { Sidebar } from '@/components/sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { supabase, Product, Profile, Transaction } from '@/lib/supabase';
import { useAuth } from '@/hooks/use-auth';
import { toast } from 'sonner';
import { Route, ArrowRightLeft, Package, Loader2, MapPin, User } from 'lucide-react';

export default function SupplyChainPage() {
  return (
    <ProtectedRoute allowedRoles={['admin', 'manufacturer', 'distributor', 'retailer']}>
      <SupplyChainContent />
    </ProtectedRoute>
  );
}

function SupplyChainContent() {
  const { profile } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [transferDialog, setTransferDialog] = useState(false);
  const [transferLoading, setTransferLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [toOwner, setToOwner] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    const [{ data: prodData }, { data: userData }, { data: txData }] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').neq('role', 'customer'),
      supabase.from('transactions').select('*, products(name), profiles!transactions_to_owner_id_fkey(full_name, role)').order('timestamp', { ascending: false }).limit(20),
    ]);
    setProducts(prodData || []);
    setUsers(userData || []);
    setTransactions(txData as any || []);
    setLoading(false);
  }

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setTransferLoading(true);

    const product = products.find((p) => p.id === selectedProduct);
    const targetUser = users.find((u) => u.id === toOwner);
    if (!product || !targetUser) {
      toast.error('Invalid selection');
      setTransferLoading(false);
      return;
    }

    const { error: txError } = await supabase.from('transactions').insert({
      product_id: selectedProduct,
      from_owner_id: product.current_owner_id,
      to_owner_id: toOwner,
      from_role: product.current_owner_role,
      to_role: targetUser.role,
      transfer_type: 'ownership',
      location,
      notes,
    });

    if (txError) {
      toast.error(txError.message);
      setTransferLoading(false);
      return;
    }

    const { error: updateError } = await supabase.from('products').update({
      current_owner_id: toOwner,
      current_owner_role: targetUser.role,
    }).eq('id', selectedProduct);

    if (updateError) {
      toast.error(updateError.message);
    } else {
      toast.success('Transfer completed successfully');
      setTransferDialog(false);
      setSelectedProduct('');
      setToOwner('');
      setLocation('');
      setNotes('');
      fetchData();
    }
    setTransferLoading(false);
  }

  const roleOrder = ['manufacturer', 'distributor', 'retailer'];
  const roleColor: Record<string, string> = {
    manufacturer: 'bg-blue-500',
    distributor: 'bg-emerald-500',
    retailer: 'bg-amber-500',
    customer: 'bg-slate-500',
    admin: 'bg-purple-500',
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 ml-0 p-4 md:ml-64 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Supply Chain Tracker</h1>
              <p className="text-muted-foreground mt-1">Track and transfer product ownership</p>
            </div>
            <Button onClick={() => setTransferDialog(true)}>
              <ArrowRightLeft className="w-4 h-4 mr-2" />
              New Transfer
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Active Products</CardTitle>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
                      ))}
                    </div>
                  ) : products.length === 0 ? (
                    <div className="text-center py-12">
                      <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No products found</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {products.map((product) => {
                        const txForProduct = transactions.filter((t) => t.product_id === product.id);
                        const currentStep = roleOrder.indexOf(product.current_owner_role || '');
                        const progress = ((currentStep + 1) / roleOrder.length) * 100;

                        return (
                          <div key={product.id} className="p-4 rounded-lg border border-border hover:bg-muted/30 transition-colors">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                                  <Package className="w-4 h-4 text-primary" />
                                </div>
                                <div>
                                  <p className="font-medium">{product.name}</p>
                                  <p className="text-xs text-muted-foreground font-mono">{product.sku}</p>
                                </div>
                              </div>
                              <span className={`text-xs font-medium px-2 py-1 rounded-full text-white ${roleColor[product.current_owner_role || ''] || 'bg-slate-500'}`}>
                                {product.current_owner_role}
                              </span>
                            </div>
                            <div className="relative">
                              <div className="h-2 bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-primary transition-all duration-500"
                                  style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                              </div>
                              <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                                {roleOrder.map((role, i) => (
                                  <span key={role} className={i <= currentStep ? 'text-primary font-medium' : ''}>
                                    {role}
                                  </span>
                                ))}
                              </div>
                            </div>
                            {txForProduct.length > 0 && (
                              <div className="mt-3 pt-3 border-t border-border">
                                <p className="text-xs text-muted-foreground mb-1">Last transfer</p>
                                <p className="text-xs">
                                  {txForProduct[0].transfer_type} to {(txForProduct[0] as any).profiles?.full_name || 'Unknown'} on {new Date(txForProduct[0].timestamp).toLocaleDateString()}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Recent Transfers</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="h-12 bg-muted rounded-lg animate-pulse" />
                    ))
                  ) : transactions.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">No transfers yet</p>
                  ) : (
                    transactions.map((tx) => (
                      <div key={tx.id} className="flex items-start gap-3 py-2 border-b border-border last:border-0">
                        <div className={`w-2 h-2 rounded-full mt-2 ${roleColor[tx.to_role || ''] || 'bg-slate-500'}`} />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{(tx as any).products?.name || 'Product'}</p>
                          <p className="text-xs text-muted-foreground">
                            {tx.from_role || 'start'} <ArrowRightLeft className="w-3 h-3 inline mx-1" /> {tx.to_role}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(tx.timestamp).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      <Dialog open={transferDialog} onOpenChange={setTransferDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New Ownership Transfer</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleTransfer} className="space-y-4">
            <div className="space-y-2">
              <Label>Product</Label>
              <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name} ({p.sku})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Transfer To</Label>
              <Select value={toOwner} onValueChange={setToOwner}>
                <SelectTrigger><SelectValue placeholder="Select recipient" /></SelectTrigger>
                <SelectContent>
                  {users.filter((u) => u.id !== profile?.id).map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.full_name || u.email} ({u.role})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Location</Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input className="pl-9" placeholder="Warehouse A, New York" value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea placeholder="Optional transfer notes..." value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTransferDialog(false)}>Cancel</Button>
              <Button type="submit" disabled={transferLoading || !selectedProduct || !toOwner}>
                {transferLoading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Transfer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
