import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { SignInButton, SignUpButton, useUser } from "@clerk/react";

export default function LandingPage() {
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  return (
    <div className="min-h-screen flex flex-col bg-background selection:bg-primary selection:text-primary-foreground">
      {/* Navigation */}
      <header className="px-6 h-16 flex items-center justify-between border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <img src={`${basePath}/logo.svg`} alt="ListingGen Logo" className="h-8 w-8" />
          <span className="font-bold text-xl text-primary tracking-tight">ListingGen</span>
        </div>
        <div className="flex items-center gap-4">
          <SignInButton mode="modal">
            <Button variant="ghost" className="font-medium">Sign In</Button>
          </SignInButton>
          <SignUpButton mode="modal">
            <Button className="font-medium bg-accent hover:bg-accent/90 text-accent-foreground">Get Started</Button>
          </SignUpButton>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-20 lg:py-32 max-w-5xl mx-auto w-full">
        <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-medium text-primary mb-8">
          🚀 The Shopify of Noon Listings
        </div>
        <h1 className="text-5xl lg:text-7xl font-extrabold text-foreground tracking-tight max-w-4xl leading-tight mb-6">
          Create <span className="text-primary">Perfect Noon Listings</span> in Seconds.
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mb-10 leading-relaxed">
          Stop wasting hours on manual data entry. Generate SEO-optimized, bilingual product listings for Noon with AI, and publish them directly to your store.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center">
          <SignUpButton mode="modal">
            <Button size="lg" className="w-full sm:w-auto h-14 px-8 text-lg bg-accent hover:bg-accent/90 text-accent-foreground shadow-lg shadow-accent/20 transition-all hover:-translate-y-1">
              Start Free Trial <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </SignUpButton>
        </div>

        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 w-full text-left">
          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm">
            <div className="h-12 w-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mb-4">
              <span className="text-2xl font-bold">1</span>
            </div>
            <h3 className="text-xl font-bold mb-2">Input Basic Details</h3>
            <p className="text-muted-foreground">Just enter your product name, category, and basic specs. Our AI handles the heavy lifting.</p>
          </div>
          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm">
            <div className="h-12 w-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mb-4">
              <span className="text-2xl font-bold">2</span>
            </div>
            <h3 className="text-xl font-bold mb-2">Generate English & Arabic</h3>
            <p className="text-muted-foreground">Instantly get highly-converting, SEO-optimized titles, descriptions, and bullet points in both languages.</p>
          </div>
          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm">
            <div className="h-12 w-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mb-4">
              <span className="text-2xl font-bold">3</span>
            </div>
            <h3 className="text-xl font-bold mb-2">Publish to Noon</h3>
            <p className="text-muted-foreground">Connect your Noon Seller API and push your new listings live with a single click.</p>
          </div>
        </div>

        {/* Pricing Section */}
        <div className="mt-32 w-full">
          <h2 className="text-3xl font-bold mb-12">Simple, transparent pricing</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto text-left">
            {/* Free */}
            <div className="bg-card border border-border p-8 rounded-2xl flex flex-col">
              <h3 className="text-xl font-bold text-foreground">Free</h3>
              <p className="text-muted-foreground mt-2 text-sm">Perfect for trying it out</p>
              <div className="my-6">
                <span className="text-4xl font-extrabold">$0</span>
                <span className="text-muted-foreground">/mo</span>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {['3 AI generations/day', '3 Noon uploads/day', 'Basic templates'].map(feature => (
                  <li key={feature} className="flex items-center text-sm">
                    <CheckCircle2 className="h-4 w-4 text-primary mr-3 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              <SignUpButton mode="modal">
                <Button variant="outline" className="w-full">Get Started</Button>
              </SignUpButton>
            </div>

            {/* Starter */}
            <div className="bg-primary border border-primary p-8 rounded-2xl flex flex-col text-primary-foreground relative transform md:-translate-y-4 shadow-xl">
              <div className="absolute top-0 right-8 transform -translate-y-1/2 bg-accent text-accent-foreground px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                Most Popular
              </div>
              <h3 className="text-xl font-bold">Starter</h3>
              <p className="text-primary-foreground/80 mt-2 text-sm">For growing sellers</p>
              <div className="my-6">
                <span className="text-4xl font-extrabold">$29</span>
                <span className="text-primary-foreground/80">/mo</span>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {['Unlimited AI generations', '20 Noon uploads/day', 'SEO optimization', 'Priority support'].map(feature => (
                  <li key={feature} className="flex items-center text-sm">
                    <CheckCircle2 className="h-4 w-4 text-accent mr-3 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              <SignUpButton mode="modal">
                <Button className="w-full bg-accent hover:bg-accent/90 text-accent-foreground border-0">Upgrade to Starter</Button>
              </SignUpButton>
            </div>

            {/* Pro */}
            <div className="bg-card border border-border p-8 rounded-2xl flex flex-col">
              <h3 className="text-xl font-bold text-foreground">Pro</h3>
              <p className="text-muted-foreground mt-2 text-sm">For high-volume sellers</p>
              <div className="my-6">
                <span className="text-4xl font-extrabold">$79</span>
                <span className="text-muted-foreground">/mo</span>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {['Unlimited AI generations', 'Unlimited Noon uploads', 'Bulk generation', 'Dedicated account manager'].map(feature => (
                  <li key={feature} className="flex items-center text-sm">
                    <CheckCircle2 className="h-4 w-4 text-primary mr-3 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              <SignUpButton mode="modal">
                <Button variant="outline" className="w-full">Upgrade to Pro</Button>
              </SignUpButton>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-8 border-t border-border mt-20 text-center text-muted-foreground text-sm">
        <p>&copy; {new Date().getFullYear()} Noon Listing Generator. All rights reserved.</p>
      </footer>
    </div>
  );
}
