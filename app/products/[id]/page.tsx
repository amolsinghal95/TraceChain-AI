'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/protected-route';
import { Sidebar } from '@/components/sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase, Product, Batch, Transaction, QrCode } from '@/lib/supabase';
import { toast } from 'sonner';
import Image from 'next/image';
import { Package, ArrowLeft, QrCode as QrIcon, History, Boxes } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export default function ProductDetailPage() {
  return (
    <ProtectedRoute>
      <ProductDetailContent />
    </ProtectedRoute>
  );
}

function ProductDetailContent() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [product, setProduct] = useState<Product | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [qrCodes, setQrCodes] = useState<QrCode[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProductData = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: prod }, { data: batchData }, { data: txData }, { data: qrData }] = await Promise.all([
        supabase.from('products').select('*').eq('id', id).single(),
        supabase.from('batches').select('*').eq('product_id', id).order('created_at', { ascending: false }),
        supabase.from('transactions').select('*').eq('product_id', id).order('timestamp', { ascending: false }),
        supabase.from('qr_codes').select('*').eq('product_id', id),
      ]);

      if (!prod) {
        toast.error('Product not found');
        router.push('/products');
        return;
      }

      setProduct(prod);
      setBatches(batchData || []);
      setTransactions(txData || []);
      setQrCodes(qrData || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    if (id) {
      fetchProductData();
    }
  }, [fetchProductData, id]);

  if (loading) {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <main className="flex-1 ml-0 p-4 md:ml-64 md:p-8">
          <div className="max-w-4xl mx-auto animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/3" />
            <div className="h-64 bg-muted rounded" />
          </div>
        </main>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 ml-0 p-4 md:ml-64 md:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.push('/products')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </div>

          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
              <div className="flex items-center gap-3 mt-2">
                <Badge variant="secondary" className="font-mono">{product.sku}</Badge>
                <Badge variant={product.status === 'active' ? 'default' : 'destructive'}>
                  {product.status}
                </Badge>
                <span className="text-sm text-muted-foreground capitalize">
                  Current: {product.current_owner_role}
                </span>
              </div>
            </div>
            {product.image_url && (
              <Image
                src={product.image_url}
                alt={product.name}
                width={96}
                height={96}
                className="w-24 h-24 rounded-lg object-cover border border-border"
              />
            )}
          </div>

          <Tabs defaultValue="overview">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="batches">Batches</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
              <TabsTrigger value="qr">QR Codes</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Product Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Category</p>
                      <p className="font-medium capitalize">{product.category}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">SKU</p>
                      <p className="font-medium font-mono">{product.sku}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <p className="font-medium capitalize">{product.status}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Current Owner Role</p>
                      <p className="font-medium capitalize">{product.current_owner_role}</p>
                    </div>
                  </div>
                  {product.description && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Description</p>
                      <p className="text-sm">{product.description}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="batches" className="space-y-4">
              {batches.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Boxes className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No batches found</p>
                  </CardContent>
                </Card>
              ) : (
                batches.map((batch) => (
                  <Card key={batch.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Batch {batch.batch_number}</p>
                          <p className="text-sm text-muted-foreground">
                            Mfg: {new Date(batch.manufacturing_date).toLocaleDateString()} | Qty: {batch.quantity}
                          </p>
                        </div>
                        <Badge variant={batch.status === 'in_production' ? 'default' : 'secondary'}>
                          {batch.status}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="history" className="space-y-4">
              {transactions.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <History className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No transaction history</p>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-0">
                    <div className="relative pl-8 py-4">
                      {transactions.map((tx, i) => (
                        <div key={tx.id} className="relative pb-8 last:pb-0">
                          <div className="absolute left-0 top-1 w-3 h-3 rounded-full bg-primary ring-4 ring-background" />
                          {i < transactions.length - 1 && (
                            <div className="absolute left-[5px] top-4 w-0.5 h-full bg-border" />
                          )}
                          <div className="ml-4">
                            <p className="text-sm font-medium capitalize">{tx.transfer_type} Transfer</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(tx.timestamp).toLocaleString()}
                            </p>
                            {tx.location && (
                              <p className="text-xs text-muted-foreground">Location: {tx.location}</p>
                            )}
                            {tx.notes && (
                              <p className="text-xs text-muted-foreground mt-1">{tx.notes}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="qr" className="space-y-4">
              {qrCodes.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <QrIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No QR codes generated</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {qrCodes.map((qr) => (
                    <Card key={qr.id}>
                      <CardContent className="p-6 flex flex-col items-center">
                        <QRCodeSVG
                          value={`${typeof window !== 'undefined' ? window.location.origin : ''}/verify?code=${qr.code}`}
                          size={160}
                        />
                        <p className="mt-4 text-xs font-mono text-muted-foreground">{qr.code}</p>
                        <Badge variant={qr.is_active ? 'default' : 'secondary'} className="mt-2">
                          {qr.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">Scans: {qr.scan_count}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
