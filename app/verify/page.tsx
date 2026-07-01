'use client';

import { useCallback, useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase, Product, Batch, Transaction, QrCode } from '@/lib/supabase';
import { toast } from 'sonner';
import { ScanLine, CheckCircle2, AlertTriangle, Package, Route, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

function VerifyContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get('code') || '';
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    qr: QrCode | null;
    product: Product | null;
    batch: Batch | null;
    transactions: Transaction[];
    isSuspicious: boolean;
    reason: string | null;
  } | null>(null);

  const handleVerify = useCallback(async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    try {
      const { data: qrData } = await supabase.from('qr_codes').select('*').eq('code', code.trim()).maybeSingle();

      if (!qrData) {
        setResult({ qr: null, product: null, batch: null, transactions: [], isSuspicious: true, reason: 'Invalid QR code - not found in database' });
        setLoading(false);
        return;
      }

      const [{ data: product }, { data: batch }, { data: txData }] = await Promise.all([
        supabase.from('products').select('*').eq('id', qrData.product_id).single(),
        qrData.batch_id ? supabase.from('batches').select('*').eq('id', qrData.batch_id).single() : Promise.resolve({ data: null }),
        supabase.from('transactions').select('*').eq('product_id', qrData.product_id).order('timestamp', { ascending: true }),
      ]);

      // Record scan
      await supabase.from('verification_scans').insert({
        qr_code_id: qrData.id,
        product_id: qrData.product_id,
        is_suspicious: false,
      });

      // Increment scan count
      await supabase.from('qr_codes').update({ scan_count: (qrData.scan_count || 0) + 1 }).eq('id', qrData.id);

      // Simple anomaly: too many scans
      const isSuspicious = (qrData.scan_count || 1) > 10;
      const reason = isSuspicious ? `Excessive scans detected (${qrData.scan_count + 1} total)` : null;

      setResult({
        qr: qrData,
        product: product || null,
        batch: batch || null,
        transactions: txData || [],
        isSuspicious,
        reason,
      });
    } catch (e) {
      toast.error('Verification failed');
    }
    setLoading(false);
  }, [code]);

  useEffect(() => {
    if (initialCode) {
      handleVerify();
    }
  }, [handleVerify, initialCode]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Verify Product</h1>
          <p className="text-muted-foreground mt-2">Enter a QR code or scan to verify authenticity</p>
        </div>

        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="code">QR Code</Label>
                <Input
                  id="code"
                  placeholder="Enter QR code (e.g., TC-ABC123)"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <ScanLine className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <ScanLine className="w-4 h-4 mr-2" />
                )}
                Verify
              </Button>
            </form>
          </CardContent>
        </Card>

        {result && (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle>Verification Result</CardTitle>
                {result.isSuspicious ? (
                  <Badge variant="destructive" className="flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Suspicious
                  </Badge>
                ) : (
                  <Badge variant="default" className="flex items-center gap-1 bg-emerald-500">
                    <CheckCircle2 className="w-3 h-3" />
                    Authentic
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {result.isSuspicious && result.reason && (
                <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                  <AlertTriangle className="w-4 h-4 inline mr-2" />
                  {result.reason}
                </div>
              )}

              {result.product ? (
                <>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Package className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{result.product.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{result.product.sku}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-muted-foreground text-xs">Category</p>
                      <p className="capitalize">{result.product.category}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Status</p>
                      <p className="capitalize">{result.product.status}</p>
                    </div>
                    {result.batch && (
                      <>
                        <div>
                          <p className="text-muted-foreground text-xs">Batch</p>
                          <p>{result.batch.batch_number}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">Manufactured</p>
                          <p>{new Date(result.batch.manufacturing_date).toLocaleDateString()}</p>
                        </div>
                      </>
                    )}
                  </div>

                  {result.transactions.length > 1 && (
                    <div>
                      <p className="text-sm font-medium mb-2 flex items-center gap-2">
                        <Route className="w-4 h-4" />
                        Product Journey
                      </p>
                      <div className="relative pl-6 space-y-3">
                        {result.transactions.map((tx, i) => (
                          <div key={tx.id} className="relative">
                            <div className="absolute -left-[19px] top-1 w-2.5 h-2.5 rounded-full bg-primary ring-2 ring-background" />
                            {i < result.transactions.length - 1 && (
                              <div className="absolute -left-[16px] top-4 w-0.5 h-full bg-border" />
                            )}
                            <p className="text-sm capitalize">{tx.transfer_type} transfer</p>
                            <p className="text-xs text-muted-foreground">
                              {tx.to_role} {tx.location && `| ${tx.location}`}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(tx.timestamp).toLocaleDateString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.qr && (
                    <div className="flex flex-col items-center pt-4 border-t border-border">
                      <QRCodeSVG
                        value={`${typeof window !== 'undefined' ? window.location.origin : ''}/verify?code=${result.qr.code}`}
                        size={120}
                      />
                      <p className="text-xs text-muted-foreground mt-2 font-mono">{result.qr.code}</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8">
                  <AlertTriangle className="w-12 h-12 text-destructive mx-auto mb-4" />
                  <p className="text-destructive font-medium">Product not found</p>
                  <p className="text-sm text-muted-foreground mt-1">This QR code does not exist in our system.</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <ScanLine className="w-8 h-8 animate-spin text-primary" />
      </div>
    }>
      <VerifyContent />
    </Suspense>
  );
}
