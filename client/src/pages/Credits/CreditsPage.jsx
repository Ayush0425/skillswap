import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CircleHelp, Clock3, LockKeyhole, Plus, Wallet } from "lucide-react";
import useAuthStore from "../../store/useAuthStore";
import api from "../../services/api";

let checkoutScript;

function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!checkoutScript) {
    checkoutScript = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        checkoutScript = undefined;
        reject(new Error("Could not load checkout. Check your connection and try again."));
      };
      document.head.append(script);
    });
  }
  return checkoutScript;
}

function formatAmount({ amount, currency }) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount / 100);
}

export default function CreditsPage() {
  const { user, updateUser } = useAuthStore();
  const [checkout, setCheckout] = useState(null);
  const [orders, setOrders] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const buying = useRef(false);

  const refresh = useCallback(async (signal) => {
    try {
      const [pack, history, recent, account] = await Promise.all([
        api.get("/credits/pack", { signal }),
        api.get("/users/me/credits", { signal }),
        api.get("/credits/orders", { signal }),
        api.get("/auth/me", { signal }),
      ]);
      if (signal?.aborted) return;
      setCheckout(pack.data);
      setTransactions(history.data.transactions);
      setOrders(recent.data.orders);
      updateUser(account.data.user);
      setLoadError("");
    } catch {
      if (!signal?.aborted) setLoadError("Could not load your credit activity.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [updateUser]);

  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  const buyCredits = async () => {
    if (buying.current) return;
    buying.current = true;
    setBusy(true);
    setNotice("");
    const reset = () => {
      buying.current = false;
      setBusy(false);
    };

    try {
      await loadCheckout();
      const { data } = await api.post("/credits/orders");
      const payment = new window.Razorpay({
        key: data.key,
        order_id: data.orderId,
        amount: data.amount,
        currency: data.currency,
        name: "SkillSwap",
        description: data.credits + " Skill Credits",
        prefill: { name: user?.name ?? "", email: user?.email ?? "" },
        theme: { color: "#174c43" },
        handler: async (result) => {
          try {
            const { data: confirmation } = await api.post("/credits/verify", result);
            setNotice(confirmation.status === "credited"
              ? confirmation.credits + " credits added to your balance."
              : "Payment is awaiting confirmation. Refresh activity shortly to check your balance.");
          } catch {
            setNotice("Payment confirmation is pending. Check recent orders before trying again.");
          } finally {
            await refresh();
            reset();
          }
        },
        modal: { ondismiss: () => { reset(); refresh(); } },
      });

      payment.on("payment.failed", () => {
        setNotice("Payment did not go through. You can retry in checkout.");
      });
      payment.open();
    } catch (error) {
      setNotice(error.response?.data?.message || error.message || "Unable to open checkout.");
      reset();
    }
  };

  const recentPending = orders.filter((order) => order.status === "pending");
  const canPay = Boolean(checkout && checkout.mode !== "unavailable");
  const available = user?.skillCredits ?? 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <header className="flex items-start justify-between flex-wrap gap-4 mb-7">
        <div>
          <h1 className="section-title text-4xl sm:text-5xl">Skill Credits</h1>
          <p className="mt-2 text-neutral-600">One credit books a 30-minute session. Your credits never expire.</p>
        </div>
        <Link to="/discover" className="btn-outline">Find a session <ArrowUpRight size={16} /></Link>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <section className="credit-balance">
          <div className="flex items-center gap-2 text-sm font-semibold"><Wallet size={17} /> Your balance</div>
          <div className="credit-balance-number">{available}</div>
          <p className="text-sm">Available to book</p>
          <div className="credit-balance-line"><LockKeyhole size={15} /> {user?.lockedCredits ?? 0} held for booked sessions</div>
        </section>

        <section className="card p-6 sm:p-7 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl">Buy credits</h2>
              <p className="text-sm text-neutral-600 mt-1">Top up when you’re ready to book again.</p>
            </div>
            <span className="stat-icon bg-primary-50 text-primary-700"><Plus size={22} /></span>
          </div>
          {checkout && (
            <div className="flex justify-between items-center gap-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
              <p className="font-semibold text-neutral-900">{checkout.pack.credits} Skill Credits</p>
              <strong className="text-xl text-neutral-900">{formatAmount(checkout.pack)}</strong>
            </div>
          )}
          {checkout?.mode === "test" && <p className="text-sm text-neutral-600">Test checkout uses simulated payments.</p>}
          {checkout?.mode === "unavailable" && <p className="text-sm text-neutral-600">Online checkout is currently unavailable.</p>}
          {checkout && <button onClick={buyCredits} disabled={!canPay || busy} className="btn-primary w-full">
            {busy ? "Checkout in progress…" : checkout.mode === "test" ? "Open test checkout" : "Continue to checkout"} <ArrowRight size={16} />
          </button>}
          <Link to="/profile" className="text-sm font-semibold inline-flex items-center gap-2">
            Add a teaching skill to earn credits <ArrowUpRight size={14} />
          </Link>
        </section>
      </div>

      {notice && <p role="status" className="card p-4 text-sm mt-5">{notice}</p>}

      <section className="card mt-6 p-6 sm:p-7">
        <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
          <div><h2 className="text-2xl">Recent activity</h2><p className="text-sm text-neutral-600 mt-1">Bookings, refunds, teaching credits, and top-ups.</p></div>
          <button className="btn-outline btn-sm" onClick={() => refresh()}>Refresh activity</button>
        </div>
        {loadError && <p role="alert" className="text-sm text-neutral-600">{loadError}</p>}
        {loading && <p className="text-sm text-neutral-600">Loading credit activity…</p>}
        {!loading && !loadError && transactions.length === 0 && recentPending.length === 0 && (
          <p className="text-sm text-neutral-600 py-3">No credit activity yet.</p>
        )}
        <ul className="divide-y divide-neutral-100">
          {recentPending.map((order) => (
            <li key={order._id} className="flex justify-between items-center gap-4 py-3">
              <div><p className="text-sm font-semibold">{order.mode === "test" ? "Test top-up" : "Top-up"} · {formatAmount(order)}</p>
                <time dateTime={order.createdAt} className="text-xs text-neutral-600">{new Date(order.createdAt).toLocaleDateString()}</time></div>
              <span className="badge-warning"><Clock3 size={12} /> Awaiting payment confirmation</span>
            </li>
          ))}
          {transactions.map((transaction) => (
            <li key={transaction._id} className="flex justify-between items-center gap-4 py-3">
              <div><p className="text-sm font-semibold">{transaction.description}</p>
                <time dateTime={transaction.createdAt} className="text-xs text-neutral-600">{new Date(transaction.createdAt).toLocaleDateString()}</time></div>
              <div className="text-right shrink-0">
                <p className={"font-bold tabular-nums " + (transaction.amount > 0 ? "text-primary-700" : "text-neutral-900")}>{transaction.amount > 0 ? "+" : ""}{transaction.amount}</p>
                <p className="text-xs text-neutral-600">{transaction.balanceAfter} available</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-sm text-neutral-600 mt-5 flex items-start gap-2">
        <CircleHelp size={17} className="shrink-0" /> Cancelling a session returns the held credit to your SkillSwap balance.
      </p>
    </div>
  );
}
