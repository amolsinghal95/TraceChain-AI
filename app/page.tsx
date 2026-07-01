'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Route,
  ShieldCheck,
  BarChart3,
  QrCode,
  ArrowRight,
  Boxes,
  Zap,
  Globe,
  Lock,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Route className="w-5 h-5 text-primary-foreground" />
              </div>
              <span>TraceChain AI</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/verify" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Verify Product
              </Link>
              <Link href="/login">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="text-center max-w-3xl mx-auto">
            <Badge variant="secondary" className="mb-6">
              <Zap className="w-3 h-3 mr-1" />
              AI-Powered Supply Chain
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              End-to-End Product
              <span className="text-primary"> Traceability</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
              Track products from manufacturer to customer with immutable audit logs,
              QR-code verification, and AI-powered anomaly detection. Secure your supply chain against counterfeits.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link href="/register">
                <Button size="lg" className="gap-2">
                  Start Free <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/verify">
                <Button size="lg" variant="outline" className="gap-2">
                  <QrCode className="w-4 h-4" />
                  Verify Product
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4">Platform Features</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Comprehensive tools for every stakeholder in the supply chain ecosystem
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard
              icon={Route}
              title="Supply Chain Tracking"
              description="Follow products from manufacturer through distributor to retailer with complete ownership history."
            />
            <FeatureCard
              icon={QrCode}
              title="QR Verification"
              description="Generate unique QR codes for every product. Customers scan to verify authenticity instantly."
            />
            <FeatureCard
              icon={ShieldCheck}
              title="Anti-Counterfeit"
              description="Immutable blockchain-inspired audit logs ensure product history cannot be tampered with."
            />
            <FeatureCard
              icon={BarChart3}
              title="AI Anomaly Detection"
              description="Machine learning algorithms detect suspicious scans, impossible travel, and counterfeit patterns."
            />
            <FeatureCard
              icon={Boxes}
              title="Batch Management"
              description="Track manufacturing dates, expiry, quantities, and batch-specific quality controls."
            />
            <FeatureCard
              icon={Globe}
              title="Global Visibility"
              description="Real-time dashboards with analytics, trends, and performance metrics across your network."
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4">How It Works</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Simple four-step process to secure your entire supply chain
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: '01', title: 'Register', desc: 'Create your account as manufacturer, distributor, or retailer.' },
              { step: '02', title: 'Create Products', desc: 'Add products with SKU, batch info, and generate QR codes.' },
              { step: '03', title: 'Transfer', desc: 'Move ownership through the supply chain with immutable records.' },
              { step: '04', title: 'Verify', desc: 'Customers scan QR codes to verify authenticity and view journey.' },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <span className="font-bold text-primary">{item.step}</span>
                </div>
                <h3 className="font-semibold mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold tracking-tight mb-4">Ready to Secure Your Supply Chain?</h2>
          <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join thousands of manufacturers, distributors, and retailers using TraceChain AI to protect their products and customers.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/register">
              <Button size="lg">Get Started Free</Button>
            </Link>
            <Link href="/verify">
              <Button size="lg" variant="outline">Try Verification</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-lg">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Route className="w-5 h-5 text-primary-foreground" />
              </div>
              <span>TraceChain AI</span>
            </div>
            <p className="text-sm text-muted-foreground">
              AI-Powered Supply Chain Traceability Platform
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description: string }) {
  return (
    <div className="p-6 rounded-xl border border-border bg-card hover:shadow-md transition-shadow">
      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}
