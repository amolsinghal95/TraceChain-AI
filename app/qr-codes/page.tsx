'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/protected-route';
import { Sidebar } from '@/components/sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase, Product, QrCode } from '@/lib/supabase';
import { toast } from 'sonner';
import { QrCode as QrIcon, Plus, Copy, Check, Package, Loader2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export default function QrCodesPage() {
  return (
    <ProtectedRoute allowedRoles={['admin', 'manufacturer', 'distributor', 'retailer']}>
      <QrCodesContent />
    </ProtectedRoute>
  );
}

function QrCodesContent() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [qrCodes, setQrCodes] = useState<QrCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [selectedBatch, setSelectedBatch] = useState('');
  const [batches, setBatches] = useState<any[]>([]);
  const [previewQr, setPreviewQr] = useState<QrCode | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    const [{ data: prodData }, { data: qrData }] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('qr_codes').select('*').order('created_at', { ascending: false }),
    ]);
    setProducts(prodData || []);
    setQrCodes(qrData || []);
    setLoading(false);
  }

  async function fetchBatches(productId: string) {
    const { data } = await supabase.from('batches').select('*').eq('product_id', productId);
    setBatches(data || []);
  }

  async function generateQr() {
    if (!selectedProduct) {
      toast.error('Select a product');
      return;
    }
    setGenerating(true);
    const code = `TC-${Date.now().toString(36).toUpperCase()}`;
    const { error } = await supabase.from('qr_codes').insert({
      product_id: selectedProduct,
      batch_id: selectedBatch || null,
      code,
      is_active: true,
      scan_count: 0,
    });

    if (error) {
      toast.error(error.message);
    } else {
      toast.success('QR code generated');
      setSelectedProduct('');
      setSelectedBatch('');
      setBatches([]);
      fetchData();
    }
    setGenerating(false);
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 ml-0 p-4 md:ml-64 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">QR Codes</h1>
              <p className="text-muted-foreground mt-1">Generate and manage product QR codes</p>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Generate New QR Code</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row items-end gap-4">
                <div className="flex-1 w-full space-y-2">
                  <Label>Product</Label>
                  <Select
                    value={selectedProduct}
                    onValueChange={(v) => {
                      setSelectedProduct(v);
                      fetchBatches(v);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name} ({p.sku})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1 w-full space-y-2">
                  <Label>Batch (optional)</Label>
                  <Select value={selectedBatch} onValueChange={setSelectedBatch} disabled={!selectedProduct}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select batch" />
                    </SelectTrigger>
                    <SelectContent>
                      {batches.map((b) => (
                        <SelectItem key={b.id} value={b.id}>Batch {b.batch_number}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={generateQr} disabled={generating || !selectedProduct}>
                  {generating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                  Generate
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Generated QR Codes</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-48 bg-muted rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : qrCodes.length === 0 ? (
                <div className="text-center py-12">
                  <QrIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No QR codes generated yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {qrCodes.map((qr) => {
                    const product = products.find((p) => p.id === qr.product_id);
                    const url = `${origin}/verify?code=${qr.code}`;
                    return (
                      <Card key={qr.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setPreviewQr(qr)}>
                        <CardContent className="p-4 flex flex-col items-center">
                          <QRCodeSVG value={url} size={120} />
                          <p className="mt-3 text-sm font-medium text-center truncate w-full">{product?.name || 'Unknown'}</p>
                          <p className="text-xs text-muted-foreground font-mono">{qr.code}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${qr.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
                              {qr.is_active ? 'Active' : 'Inactive'}
                            </span>
                            <span className="text-xs text-muted-foreground">{qr.scan_count} scans</span>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <Dialog open={!!previewQr} onOpenChange={() => setPreviewQr(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>QR Code</DialogTitle>
          </DialogHeader>
          {previewQr && (
            <div className="flex flex-col items-center space-y-4">
              <QRCodeSVG value={`${origin}/verify?code=${previewQr.code}`} size={200} />
              <div className="text-center">
                <p className="text-sm font-medium">{products.find((p) => p.id === previewQr.product_id)?.name}</p>
                <p className="text-xs text-muted-foreground font-mono mt-1">{previewQr.code}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(`${origin}/verify?code=${previewQr.code}`);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                Copy Link
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
