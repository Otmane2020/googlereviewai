import { useState, useEffect } from "react";
import { useNavigate } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { RankiLogo } from "@/components/StarlinkoLogo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Minus, Trash2, ArrowLeft, Lock, Check, Zap, FileText, CreditCard, ChevronRight } from "lucide-react";
import StripePaymentForm from "@/components/StripePaymentForm";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BrandSparkle } from "@/components/BrandSparkle";

// Available modules for upsell
const AVAILABLE_MODULES = [
  {
    priceKeyMonthly: "aeo_monthly",
    priceKeyYearly: "aeo_yearly",
    name: "ChatGPT Rank (GEO)",
    description: "Get cited by ChatGPT & Perplexity",
    priceMonthly: 49,
    priceYearly: 39.2,
    icon: Zap,
    badge: "83% of pros",
    preChecked: true,
  },
  {
    priceKeyMonthly: "seo_monthly",
    priceKeyYearly: "seo_yearly",
    name: "SEO AutoPost",
    description: "1 SEO article/day auto-published",
    priceMonthly: 49,
    priceYearly: 39.2,
    icon: FileText,
    badge: null,
    preChecked: false,
  },
];

// Credit packs for upsell
const CREDIT_PACKS = [
  { priceKey: "credits_100", name: "100 credits", price: 29, credits: 100 },
  { priceKey: "credits_330", name: "330 credits", price: 89, credits: 330, badge: "Popular" },
];

const Checkout = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const {
    items,
    billingCycle,
    setBillingCycle,
    addItem,
    removeItem,
    updateQuantity,
    toggleItem,
    hasItem,
    totalToday,
    totalRecurring,
    clearCart,
  } = useCart();
  const [isProcessing, setIsProcessing] = useState(false);
  const [abandonedCartSaved, setAbandonedCartSaved] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!loading && items.length === 0) {
      navigate("/choose-plan");
    }
  }, [items, loading, navigate]);

  // Track abandoned cart: save cart state when user arrives on checkout
  useEffect(() => {
    if (!user || items.length === 0 || abandonedCartSaved || loading) return;

    const saveAbandonedCart = async () => {
      try {
        // Check if there's already a recent non-converted cart for this user
        const { data: existing } = await supabase
          .from("abandoned_carts")
          .select("id, created_at")
          .eq("user_id", user.id)
          .eq("converted", false)
          .order("created_at", { ascending: false })
          .limit(1);

        const recentCart = existing?.[0];
        const isRecent = recentCart && 
          (Date.now() - new Date(recentCart.created_at).getTime()) < 24 * 60 * 60 * 1000;

        if (isRecent) {
          // Update existing cart with latest items
          await supabase
            .from("abandoned_carts")
            .update({
              cart_items: items.map(i => ({ name: i.name, price: i.price, quantity: i.quantity, type: i.type })),
              billing_cycle: billingCycle,
              total_amount: totalToday,
            })
            .eq("id", recentCart.id);
        } else {
          // Get user email
          const { data: profile } = await supabase
            .from("profiles")
            .select("email, full_name")
            .eq("id", user.id)
            .single();

          if (profile?.email) {
            await supabase
              .from("abandoned_carts")
              .insert({
                user_id: user.id,
                email: profile.email,
                full_name: profile.full_name,
                cart_items: items.map(i => ({ name: i.name, price: i.price, quantity: i.quantity, type: i.type })),
                billing_cycle: billingCycle,
                total_amount: totalToday,
              });
          }
        }

        setAbandonedCartSaved(true);
        console.log("[Checkout] Abandoned cart tracked");
      } catch (err) {
        console.error("[Checkout] Error saving abandoned cart:", err);
      }
    };

    saveAbandonedCart();
  }, [user, items, loading, abandonedCartSaved, billingCycle, totalToday]);

  const planItem = items.find((item) => item.type === "plan");

  const handleToggleBilling = (checked: boolean) => {
    const newCycle = checked ? "yearly" : "monthly";
    setBillingCycle(newCycle);
  };

  const handleToggleModule = (module: (typeof AVAILABLE_MODULES)[0]) => {
    const priceKey = billingCycle === "yearly" ? module.priceKeyYearly : module.priceKeyMonthly;
    const price = billingCycle === "yearly" ? module.priceYearly : module.priceMonthly;

    toggleItem({
      type: "module",
      priceKey,
      name: module.name,
      description: module.description,
      price,
      quantity: 1,
      isRecurring: true,
      interval: billingCycle === "yearly" ? "year" : "month",
    });
  };

  const handleAddCredits = (pack: (typeof CREDIT_PACKS)[0]) => {
    if (hasItem(pack.priceKey)) {
      const item = items.find((i) => i.priceKey === pack.priceKey);
      if (item) removeItem(item.id);
    } else {
      addItem({
        type: "credits",
        priceKey: pack.priceKey,
        name: pack.name,
        description: `${pack.credits} AI credits`,
        price: pack.price,
        quantity: 1,
        isRecurring: false,
      });
    }
  };

  const [paymentData, setPaymentData] = useState<{
    clientSecret: string;
    publishableKey: string;
    amount: number;
  } | null>(null);

  const handleProceedToPayment = async () => {
    if (!user || items.length === 0) return;

    setIsProcessing(true);
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("email, full_name")
        .eq("id", user.id)
        .maybeSingle();

      const { data, error } = await supabase.functions.invoke(
        "create-payment-intent",
        {
          body: {
            email: profile?.email,
            items: items.map((item) => ({
              name: item.name,
              productKey: item.priceKey,
              price: item.price,
              quantity: item.quantity,
            })),
          },
        }
      );

      if (error) throw error;
      if (!data?.clientSecret) throw new Error("Missing client secret");

      setPaymentData({
        clientSecret: data.clientSecret,
        publishableKey: data.publishableKey,
        amount: data.amount,
      });

      if (typeof window !== "undefined" && (window as any).lintrk) {
        (window as any).lintrk("track", { conversion_id: 21122002 });
      }
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error("Erreur de paiement. Veuillez réessayer.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="reviewai-flow reviewai-flow-page min-h-screen safe-area-insets pb-44">
      {/* ClipMotion-style bar: back pill on the left, the steps as pills on the right. */}
      <header className="cm-header mx-auto max-w-lg px-4">
        <button type="button" onClick={() => navigate("/choose-plan")} className="cm-navbtn" aria-label="Back">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <ol className="cm-steps" aria-label="Checkout progress">
          <li className="done">Plan</li>
          <li className="on" aria-current="step">Cart</li>
          <li>Payment</li>
        </ol>
        <Lock className="h-4 w-4 text-muted-foreground" aria-label="Secure checkout" />
      </header>

      <main className="px-4 py-2 space-y-4 max-w-lg mx-auto">
        <h1 className="text-xl font-bold">Your order</h1>
        <div>
          <p className="mb-1.5 text-[13px] text-muted-foreground">Billing</p>
          <div className="cm-seg" role="group" aria-label="Billing">
            <button type="button" aria-pressed={billingCycle === "monthly"} onClick={() => handleToggleBilling(false)}>
              Monthly
            </button>
            <button type="button" aria-pressed={billingCycle === "yearly"} onClick={() => handleToggleBilling(true)}>
              Yearly <span className="cm-pro">-20%</span>
            </button>
          </div>
        </div>

        {/* Plan Card - iOS Style */}
        {planItem && (
          <div className="cm-card overflow-hidden">
            <div className="px-4 py-2 bg-secondary/10 border-b border-border/50">
              <div className="flex items-center gap-2 text-xs text-secondary font-medium">
                <Check className="h-3.5 w-3.5" />
                Selected plan
              </div>
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{planItem.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{planItem.description}</p>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-primary">${planItem.price}</span>
                  <span className="text-xs text-muted-foreground">/{billingCycle === "yearly" ? "yr" : "mo"}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modules Upsell - iOS Style Cards */}
        <div className="cm-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border/50">
            <div className="flex items-center gap-2">
              <BrandSparkle className="h-4 w-4 text-accent" />
              <span className="font-semibold text-sm">Recommended add-ons</span>
            </div>
          </div>
          <div className="divide-y divide-border/50">
            {AVAILABLE_MODULES.map((module) => {
              const priceKey = billingCycle === "yearly" ? module.priceKeyYearly : module.priceKeyMonthly;
              const isSelected = hasItem(priceKey);
              const price = billingCycle === "yearly" ? module.priceYearly : module.priceMonthly;
              const Icon = module.icon;
              const currentItem = items.find((i) => i.priceKey === priceKey);

              return (
                <div key={module.priceKeyMonthly} className="p-4">
                  <div 
                    className="flex items-start gap-3"
                    onClick={() => handleToggleModule(module)}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected ? "bg-secondary text-white" : "bg-muted"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">{module.name}</span>
                        {module.badge && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-accent/10 text-accent border-accent/30">
                            💡 {module.badge}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{module.description}</p>
                      
                      {/* Quantity selector */}
                      {isSelected && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Locations:</span>
                          <div className="flex items-center gap-1 bg-muted rounded-lg">
                            <button
                              className="p-1.5 hover:bg-muted-foreground/10 rounded-l-lg transition-colors"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (currentItem && currentItem.quantity > 1) {
                                  updateQuantity(currentItem.id, currentItem.quantity - 1);
                                }
                              }}
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-6 text-center text-sm font-medium">
                              {currentItem?.quantity || 1}
                            </span>
                            <button
                              className="p-1.5 hover:bg-muted-foreground/10 rounded-r-lg transition-colors"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (currentItem) {
                                  updateQuantity(currentItem.id, currentItem.quantity + 1);
                                }
                              }}
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <span className="font-semibold text-sm">+${price}</span>
                        <span className="text-[10px] text-muted-foreground block">/{billingCycle === "yearly" ? "yr" : "mo"}</span>
                      </div>
                      <Switch 
                        checked={isSelected} 
                        onCheckedChange={() => handleToggleModule(module)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Credit Packs - iOS Style */}
        <div className="cm-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border/50">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              <span className="font-semibold text-sm">Bonus credits</span>
              <Badge variant="outline" className="text-[10px] ml-auto">One-time</Badge>
            </div>
          </div>
          <div className="p-3 grid grid-cols-2 gap-2">
            {CREDIT_PACKS.map((pack) => {
              const isSelected = hasItem(pack.priceKey);
              return (
                <button
                  key={pack.priceKey}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleAddCredits(pack)}
                  className="cm-choice min-h-[72px] p-3 text-left"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-sm">{pack.name}</span>
                    {pack.badge && (
                      <span className="cm-badge">{pack.badge}</span>
                    )}
                  </div>
                  <span className="font-bold text-sky-300">${pack.price}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cart Summary - Mobile */}
        <div className="cm-card p-4">
          <h3 className="font-semibold text-sm mb-3">Summary</h3>
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="truncate">{item.name}</span>
                  {item.quantity > 1 && (
                    <span className="text-muted-foreground">×{item.quantity}</span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-medium">${(item.price * item.quantity).toFixed(2)}</span>
                  {item.type !== "plan" && (
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-destructive p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Fixed Bottom CTA - iOS Style */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#060a16]/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
        <div className="max-w-lg mx-auto">
          {/* Pricing Summary */}
          <div className="flex items-end justify-between mb-3">
            <div>
              <p className="text-xs text-muted-foreground">Total today</p>
              <p className="text-2xl font-bold">
                ${totalToday.toFixed(2)}
              </p>
            </div>
            {totalRecurring > 0 && (
              <p className="text-sm text-muted-foreground">
                Then ${totalRecurring.toFixed(2)}/{billingCycle === "yearly" ? "yr" : "mo"}
              </p>
            )}
          </div>
          
          {/* CTA Button */}
          <Button
            className="cm-btn"
            size="lg"
            onClick={handleProceedToPayment}
            disabled={isProcessing || items.length === 0}
          >
            {isProcessing ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : (
              <>
                <Lock className="mr-2 h-4 w-4" />
                Continue to payment
                <ChevronRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
          
          <p className="text-[10px] text-center text-muted-foreground mt-2">
            Secure payment by Stripe · Cancel anytime
          </p>
        </div>
      </div>

      {/* Embedded Stripe Payment Dialog */}
      <Dialog open={!!paymentData} onOpenChange={(o) => !o && setPaymentData(null)}>
        <DialogContent className="reviewai-flow max-w-md border-border bg-card text-foreground">
          <DialogHeader>
            <DialogTitle>Complete payment</DialogTitle>
          </DialogHeader>
          {paymentData && user?.email && (
            <StripePaymentForm
              clientSecret={paymentData.clientSecret}
              publishableKey={paymentData.publishableKey}
              amount={paymentData.amount}
              email={user.email}
              returnUrl={`${window.location.origin}/payment-success`}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Checkout;
