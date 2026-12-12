import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useSubscription } from "../context/SubscriptionContext";
import toast from "react-hot-toast";
import { Check } from "lucide-react";
import { shortDate } from "../lib/format";
import { Spinner, EmptyState } from "../components/ui";
import PlanCards, { PeriodSwitch } from "../components/PlanCards";
import { PlanCompare, Assurances, PriceFaq } from "../components/PricingExtras";
import { INCLUDED } from "../lib/pricing";

// ─── Load Razorpay script ─────────────────────────────────────────────────────
function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script    = document.createElement("script");
    script.src      = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload   = () => resolve(true);
    script.onerror  = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Pricing() {
  const navigate = useNavigate();
  const { plan: currentPlan, sub, refresh } = useSubscription();

  const [plans,   setPlans]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [paying,  setPaying]  = useState(null); // planId being processed
  const [chosen,  setChosen]  = useState(null); // billing period picked here
  const [stopping, setStopping] = useState(false);

  useEffect(() => {
    api.get("/subscriptions/plans")
      .then(({ data }) => setPlans(data.plans))
      .catch(() => toast.error("Could not load plans"))
      .finally(() => setLoading(false));
  }, []);

  const paidUntil = currentPlan?.price > 0 && sub?.currentPeriodEnd ? new Date(sub.currentPeriodEnd) : null;
  const currentPeriod = sub?.billingPeriod || "monthly";
  const period = chosen || (paidUntil ? currentPeriod : "yearly");
  const renewsByItself = Boolean(sub?.razorpaySubscriptionId) && sub?.status === "active";

  // Stops the automatic payment; the plan stays until the paid period ends
  const stopRenewal = async () => {
    if (!window.confirm(`Stop automatic payments? Your ${currentPlan.displayName} plan stays until ${shortDate(paidUntil)}.`)) return;
    setStopping(true);
    try {
      await api.post("/subscriptions/cancel");
      toast.success("Automatic payment stopped");
      await refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not stop it. Please try again.");
    } finally {
      setStopping(false);
    }
  };

  // ── Handle subscribe / upgrade ─────────────────────────────────────────────
  const handleSubscribe = async (plan) => {
    if (plan.price === 0) return; // free plan — nothing to pay
    // A different plan starts today
    if (paidUntil > new Date() && currentPlan.name !== plan.name &&
      !window.confirm(`Your ${currentPlan.displayName} plan is paid until ${shortDate(paidUntil)}. The ${plan.displayName} plan starts today and the remaining days are not carried over. Continue?`)) {
      return;
    }

    setPaying(plan._id);
    try {
      // 1. Load Razorpay checkout script
      const loaded = await loadRazorpay();
      if (!loaded) {
        toast.error("Could not load the payment window. Check your internet connection.");
        setPaying(null);
        return;
      }

      // 2. Create order on backend
      const { data } = await api.post("/subscriptions/create-order", {
        planId: plan._id,
        period,
        autoRenew: true,
      });
      if (data.autoRenewUnavailable) {
        toast("Automatic payment is not available right now, so this pays for one month.", { duration: 6000 });
      }

      // 3. Open Razorpay checkout modal
      const options = {
        key:          data.keyId,
        amount:       data.amount,
        currency:     data.currency || "INR",
        name:         "MunimBook",
        image:        `${window.location.origin}/favicon.svg`,
        description:  data.autoRenew ? `${data.plan.name} plan, renews monthly` : `${data.plan.name} plan, ${period === "yearly" ? "one year" : "one month"}`,
        order_id:     data.orderId,          // for order-based
        subscription_id: data.subscriptionId, // for subscription-based
        prefill: {
          name:  data.user.name,
          email: data.user.email,
        },
        theme:   { color: "#1C2763" },
        modal:   {
          ondismiss: () => {
            setPaying(null);
            toast("Payment cancelled");
          },
        },

        // 4. Verify on success
        handler: async (response) => {
          try {
            await api.post("/subscriptions/verify-payment", {
              razorpay_order_id:        response.razorpay_order_id,
              razorpay_payment_id:      response.razorpay_payment_id,
              razorpay_signature:       response.razorpay_signature,
              razorpay_subscription_id: response.razorpay_subscription_id,
            });

            toast.success(`You are now on the ${plan.displayName} plan`);
            await refresh(); // refresh subscription context
            navigate("/");
          } catch {
            toast.error("Payment received, but the plan was not activated. Contact support.");
          } finally {
            setPaying(null);
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (response) => {
        toast.error(`Payment failed: ${response.error.description}`);
        setPaying(null);
      });
      rzp.open();

    } catch (err) {
      toast.error(err.response?.data?.message || "Could not start the payment");
      setPaying(null);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner /></div>;
  }
  if (!plans.length) {
    return <EmptyState title="No plans are available right now" />;
  }

  const action = (plan, featured) => {
    const inUse = currentPlan?.name === plan.name;
    // The plan in use can be renewed, or moved from monthly to yearly
    const renewing = inUse && plan.price > 0 && period === "yearly";
    return (
      <button
        onClick={() => handleSubscribe(plan)}
        disabled={paying !== null || plan.price === 0 || (inUse && !renewing)}
        className={`w-full h-11 ${featured && !inUse ? "btn-amber" : "btn-secondary"}`}
      >
        {paying === plan._id
          ? "Opening payment…"
          : renewing
            ? currentPeriod === "yearly" ? "Add another year" : "Switch to yearly"
            : inUse
              ? "Current plan"
              : plan.price === 0
                ? "Free"
                : plan.name === "growth" ? `Get ${plan.displayName}` : `Choose ${plan.displayName}`}
      </button>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header className="text-center">
        <h1 className="text-3xl font-bold text-slate-900">Pick the plan that fits your business</h1>
        <p className="mt-2 text-slate-600">Bill more, chase less, and know your numbers. Upgrade or cancel any time.</p>
      </header>
      {paidUntil && paidUntil > new Date() && currentPlan?.price > 0 && (
        <div className="card flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
          <p className="flex-1 min-w-[14rem] text-slate-700">
            {renewsByItself
              ? <>Your <b>{currentPlan.displayName}</b> plan renews by itself on <b>{shortDate(paidUntil)}</b>.</>
              : sub?.status === "cancelled"
                ? <>Your <b>{currentPlan.displayName}</b> plan will not renew. It ends on <b>{shortDate(paidUntil)}</b>.</>
                : <>Your <b>{currentPlan.displayName}</b> plan is paid until <b>{shortDate(paidUntil)}</b> and does not renew by itself.</>}
          </p>
          {renewsByItself && (
            <button onClick={stopRenewal} disabled={stopping} className="btn-secondary btn-sm">
              {stopping ? "Stopping…" : "Stop automatic payment"}
            </button>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <PeriodSwitch period={period} onChange={setChosen} plans={plans} />
      </div>

      <div className="pt-3"><PlanCards plans={plans} period={period} current={currentPlan?.name} action={action} /></div>
      <Assurances />
      <PlanCompare plans={plans} />

      <section className="card p-5">
        <h2 className="text-sm font-semibold mb-3">In every plan</h2>
        <ul className="grid sm:grid-cols-2 gap-2 text-sm text-slate-600">
          {INCLUDED.map((feature) => (
            <li key={feature} className="flex items-center gap-2">
              <Check className="w-4 h-4 text-brand-600 flex-shrink-0" /> {feature}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-slate-500">Payments are processed by Razorpay.</p>
      </section>
      <PriceFaq />
    </div>
  );
}
