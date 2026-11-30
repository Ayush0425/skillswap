import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import CreditTopup from "../models/CreditTopup.js";
import CreditTransaction from "../models/CreditTransaction.js";
import User from "../models/User.js";
import { runInTransaction } from "../utils/transaction.js";

const pack = Object.freeze({ credits: 5, amount: 9900, currency: "INR" });
const issue = (statusCode, message) => Object.assign(new Error(message), { statusCode });

function config() {
  const key = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !webhookSecret) return null;
  if (key?.startsWith("rzp_test_")) return { key, secret, webhookSecret, mode: "test" };
  if (process.env.CREDIT_PAYMENTS_LIVE === "true" && key?.startsWith("rzp_live_")) {
    return { key, secret, webhookSecret, mode: "live" };
  }
  return null;
}

function validSignature(data, signature, secret) {
  if (typeof signature !== "string" || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(data).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

async function providerRequest(path, settings, body) {
  let response;
  try {
    response = await fetch("https://api.razorpay.com/v1" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Basic " + Buffer.from(settings.key + ":" + settings.secret).toString("base64"),
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw issue(502, "Checkout provider is temporarily unavailable.");
  }
  if (!response.ok) throw issue(502, "Checkout provider could not process this request.");
  return response.json();
}

async function grantCredits(topup, payment) {
  if (payment?.status !== "captured" ||
      payment.order_id !== topup.orderId || payment.amount !== topup.amount ||
      payment.currency !== topup.currency || typeof payment.id !== "string" ||
      !/^pay_[a-zA-Z0-9]+$/.test(payment.id) || Number(payment.amount_refunded || 0) !== 0) {
    throw issue(409, "The captured payment could not be matched to this top-up.");
  }

  return runInTransaction(async (session) => {
    const credited = await CreditTopup.findOneAndUpdate(
      { _id: topup._id, status: "pending" },
      { $set: { status: "credited", paymentId: payment.id } },
      { new: true, session },
    );
    if (!credited) {
      const existing = await CreditTopup.findById(topup._id).session(session);
      if (existing?.status !== "credited" || existing.paymentId !== payment.id) {
        throw issue(409, "This order has a different recorded payment.");
      }
      return existing.credits;
    }

    const user = await User.findByIdAndUpdate(
      credited.user,
      { $inc: { skillCredits: credited.credits } },
      { new: true, session },
    );
    if (!user) throw issue(409, "This SkillSwap account is unavailable.");

    await new CreditTransaction({
      user: user._id,
      amount: credited.credits,
      type: "purchase",
      topup: credited._id,
      description: credited.mode === "test" ? "Test checkout top-up" : "Purchased Skill Credits",
      balanceAfter: user.skillCredits,
    }).save({ session });

    return credited.credits;
  });
}

export function getCreditPack(req, res) {
  res.json({ pack, mode: config()?.mode ?? "unavailable" });
}

export async function createTopup(req, res, next) {
  try {
    const settings = config();
    if (!settings) throw issue(503, "Online top-ups are unavailable.");
    const order = await providerRequest("/orders", settings, {
      amount: pack.amount,
      currency: pack.currency,
      receipt: randomUUID(),
    });
    if (typeof order.id !== "string" || order.amount !== pack.amount || order.currency !== pack.currency) {
      throw issue(502, "Checkout provider returned an invalid order.");
    }
    await CreditTopup.create({ ...pack, user: req.user._id, mode: settings.mode, orderId: order.id });
    res.status(201).json({ ...pack, key: settings.key, mode: settings.mode, orderId: order.id });
  } catch (error) {
    next(error);
  }
}

export async function verifyTopup(req, res, next) {
  try {
    const settings = config();
    if (!settings) throw issue(503, "Online top-ups are unavailable.");
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body ?? {};
    if (typeof orderId !== "string" || !/^order_[a-zA-Z0-9]+$/.test(orderId) ||
        typeof paymentId !== "string" || !/^pay_[a-zA-Z0-9]+$/.test(paymentId)) {
      throw issue(400, "Invalid checkout response.");
    }
    const topup = await CreditTopup.findOne({ orderId, user: req.user._id, mode: settings.mode });
    if (!topup) throw issue(404, "Top-up order not found.");
    if (!validSignature(orderId + "|" + paymentId, signature, settings.secret)) {
      throw issue(400, "Could not verify checkout.");
    }
    if (topup.status === "credited" && topup.paymentId === paymentId) {
      return res.json({ status: "credited", credits: topup.credits });
    }
    const payment = await providerRequest("/payments/" + paymentId, settings);
    if (payment.id !== paymentId) throw issue(502, "Checkout provider returned a mismatched payment.");
    if (payment.status === "authorized") return res.status(202).json({ status: "pending" });
    const credits = await grantCredits(topup, payment);
    res.json({ status: "credited", credits });
  } catch (error) {
    next(error);
  }
}

export async function listTopups(req, res, next) {
  try {
    const orders = await CreditTopup.find({ user: req.user._id })
      .select("status credits amount currency mode createdAt")
      .sort({ createdAt: -1 }).limit(10);
    res.json({ orders });
  } catch (error) {
    next(error);
  }
}

export async function topupWebhook(req, res, next) {
  try {
    const settings = config();
    if (!settings) throw issue(503, "Online top-ups are unavailable.");
    if (!Buffer.isBuffer(req.body) || !validSignature(req.body, req.get("x-razorpay-signature"), settings.webhookSecret)) {
      throw issue(400, "Invalid webhook signature.");
    }
    let event;
    try { event = JSON.parse(req.body.toString("utf8")); }
    catch { throw issue(400, "Invalid webhook body."); }
    if (event.event !== "payment.captured") return res.sendStatus(204);
    const payment = event.payload?.payment?.entity;
    if (typeof payment?.order_id !== "string") throw issue(400, "Missing payment order.");
    const topup = await CreditTopup.findOne({ orderId: payment.order_id, mode: settings.mode });
    if (topup) await grantCredits(topup, payment);
    res.sendStatus(204);
  } catch (error) {
    next(error);
  }
}
