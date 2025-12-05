require("dotenv").config();
const express = require("express");
const Stripe = require("stripe");
const bodyParser = require("body-parser");
const mysql = require("mysql2/promise");
const cors = require("cors");

const app = express();
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

// -------------------------
// MYSQL CONNECTION POOL
// -------------------------
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
});

// -------------------------
// 1) STRIPE WEBHOOK (RAW BODY REQUIRED)
// -------------------------
app.post(
  "/webhook",
  bodyParser.raw({ type: "application/json" }),
  async (req, res) => {
    const sig = req.headers["stripe-signature"];
    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );
      console.log("Webhook received:", event.type);
    } catch (err) {
      console.error("❌ Webhook Signature Error:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const paymentIntentId = session.payment_intent;

      try {
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

        const conn = await pool.getConnection();
        await conn.execute(
          `INSERT INTO payments 
            (customer_name, customer_email, amount_cents, currency, payment_id, payment_status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, NOW())`,
          [
            session.metadata.customer_name,         // Correct metadata
            session.customer_details.email,         // Correct email field
            paymentIntent.amount_received,
            paymentIntent.currency,
            paymentIntent.id,
            paymentIntent.status,
          ]
        );
        conn.release();

        console.log("✔ Payment stored in database:", paymentIntent.id);
      } catch (err) {
        console.error("❌ Failed to save payment:", err);
      }
    }

    res.json({ received: true });
  }
);

// -------------------------
// 2) EXPRESS JSON (must be AFTER webhook)
// -------------------------
app.use(cors());
app.use(express.json());

// -------------------------
// Create Checkout Session
// -------------------------
app.post("/create-checkout-session", async (req, res) => {
  try {
    const { customer_name, customer_email, items } = req.body;

    const line_items = items.map((item) => ({
      price_data: {
        currency: "inr",
        product_data: { name: item.title, images: [item.image] },
        unit_amount: item.unit_amount,
      },
      quantity: item.quantity,
    }));

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items,
      customer_email,
      metadata: { customer_name },
      success_url: `${process.env.SUCCESS_URL}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: process.env.CANCEL_URL,
    });

    return res.json({ url: session.url });

  } catch (err) {
    console.error("Checkout error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// -------------------------
// START SERVER
// -------------------------
app.listen(process.env.PORT, () => {
  console.log("🚀 Backend running on port", process.env.PORT);
});
