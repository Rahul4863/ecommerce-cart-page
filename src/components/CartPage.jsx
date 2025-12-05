// src/pages/CartPage.jsx
import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { increaseQty, decreaseQty, removeItem } from "../redux/cartSlice";

function CartPage() {
  const cart = useSelector((state) => state.cart.items);
  const dispatch = useDispatch();

  const [showCheckout, setShowCheckout] = useState(false);
  const [custName, setCustName] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const totalAmount = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const handleProceed = async (e) => {
    e.preventDefault();
    if (!custName || !custEmail) {
      setError("Please provide name and email");
      return;
    }
    setError("");
    setLoading(true);

    try {
      // Prepare payload: send minimal info to server (line_items)
      const line_items = cart.map((item) => ({
        id: item.id,
        title: item.title,
        unit_amount: Math.round(item.price * 100), // price in cents
        quantity: item.quantity,
        image: item.image,
      }));

      const res = await fetch("http://localhost:4242/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          customer_name: custName,
          customer_email: custEmail,
          items: line_items,
          // optional: pass metadata you want stored
        })
      });

      const data = await res.json();
      setLoading(false);
      if (data.url) {
        // redirect to Stripe Checkout
        window.location.href = data.url;
      } else {
        setError(data.message || "Failed to create checkout session");
      }
    } catch (err) {
      console.error(err);
      setLoading(false);
      setError("Server error. Check console.");
    }
  };

  return (
    <div className="container py-4">
      <h2 className="mb-4">Your Cart</h2>

      {cart.length === 0 ? (
        <h4>No items in cart</h4>
      ) : (
        <>
          {cart.map((item) => (
            <div key={item.id} className="card mb-3">
              <div className="row g-0 align-items-center">
                <div className="col-md-2 text-center p-2">
                  <img
                    src={item.image}
                    alt={item.title}
                    style={{ height: "100px", objectFit: "contain" }}
                  />
                </div>

                <div className="col-md-6">
                  <h5>{item.title}</h5>
                  <p className="text-muted">{item.category}</p>
                  <h5>₹ {(item.price * item.quantity).toFixed(2)}</h5>
                </div>

                <div className="col-md-2 text-center">
                  <div className="d-flex justify-content-center align-items-center gap-2">
                    <button
                      className="btn btn-secondary"
                      onClick={() => dispatch(decreaseQty(item.id))}
                    >
                      –
                    </button>

                    <span className="fw-bold">{item.quantity}</span>

                    <button
                      className="btn btn-secondary"
                      onClick={() => dispatch(increaseQty(item.id))}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="col-md-2 text-center">
                  <button
                    className="btn btn-danger"
                    onClick={() => dispatch(removeItem(item.id))}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}

          <h3 className="mt-4">Total: ₹ {totalAmount.toFixed(2)}</h3>

          <div className="mt-3">
            <button
              className="btn btn-primary"
              onClick={() => setShowCheckout(true)}
            >
              Proceed to Pay
            </button>
          </div>
        </>
      )}

      {/* Simple checkout modal */}
      {showCheckout && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          role="dialog"
          style={{ background: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog" role="document">
            <form className="modal-content" onSubmit={handleProceed}>
              <div className="modal-header">
                <h5 className="modal-title">Checkout</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowCheckout(false)}
                />
              </div>
              <div className="modal-body">
                {error && <div className="alert alert-danger">{error}</div>}

                <div className="mb-3">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={custEmail}
                    onChange={(e) => setCustEmail(e.target.value)}
                  />
                </div>

                <div className="mb-3">
                  <strong>Total: </strong> ₹ {totalAmount.toFixed(2)}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCheckout(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-success"
                  disabled={loading}
                >
                  {loading ? "Processing..." : "Pay with Stripe"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CartPage;
