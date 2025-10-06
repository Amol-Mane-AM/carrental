// src/Pages/BookingConfirmation.jsx
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axiosInstance from "../Utils/axiosInstance";

export default function BookingConfirmation() {
  const location = useLocation();
  const navigate = useNavigate();

  // Expect booking object passed via location.state.booking
  const initialBooking = location.state?.booking || null;

  const [booking, setBooking] = useState(initialBooking);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!booking) {
      setMessage(
        "Booking details not found. If you just booked, you should be redirected here with booking data. You can also visit My Bookings."
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // helper to dynamically load Razorpay checkout script
  function loadRazorpayScript() {
    return new Promise((resolve, reject) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
      document.body.appendChild(script);
    });
  }

  async function handleRazorpayPay() {
    setError("");
    setMessage("");

    if (!booking || !booking.id) {
      setError("Booking missing. Please go back to the booking page.");
      return;
    }

    setProcessing(true);
    try {
      // 1) Create order on server (returns order details + keyId)
      const resp = await axiosInstance.post(`/booking/payment/order/${booking.id}`);
      const data = resp.data;
      if (!data || !data.order) {
        throw new Error("Failed to create payment order");
      }

      const order = data.order;
      const keyId = data.keyId || (data.order && data.order.key) || null;
      // amount is returned in paise
      const amountPaise = order.amount;

      // 2) Load Razorpay script
      await loadRazorpayScript();

      // 3) Open checkout
      const options = {
        key: keyId,
        amount: amountPaise, // in paise
        currency: order.currency || "INR",
        name: booking.car?.brand + " " + booking.car?.model,
        description: `Booking #${booking.id}`,
        order_id: order.id,
        handler: async function (response) {
          // response: { razorpay_payment_id, razorpay_order_id, razorpay_signature }
          try {
            setProcessing(true);
            const payload = {
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            };

            const confirmResp = await axiosInstance.post(
              `/booking/payment/confirm/${booking.id}`,
              payload
            );
            const updated = confirmResp.data;
            setMessage("Payment successful — booking is awaiting admin approval.");
            if (updated && updated.id) setBooking(updated);

            // redirect to bookings after a short delay
            setTimeout(() => navigate("/bookings"), 1200);
          } catch (err) {
            console.error("Payment confirmation failed:", err);
            const msg =
              err?.response?.data?.message || err?.message || "Failed to confirm payment with server.";
            setError(msg);
          } finally {
            setProcessing(false);
          }
        },
        prefill: {
          name: booking.user?.fullname || booking.user?.name || "",
          email: booking.user?.email || "",
        },
        notes: {
          bookingId: String(booking.id),
        },
        theme: {
          color: "#0d6efd",
        },
      };

      const rzp = new window.Razorpay(options);

      rzp.on("payment.failed", function (response) {
        console.error("Razorpay payment failed:", response);
        const errMsg = response.error?.description || "Payment failed or was cancelled.";
        setError(errMsg);
        setProcessing(false);
      });

      // open checkout
      rzp.open();
    } catch (err) {
      console.error("Razorpay flow error:", err);
      const msg = err?.response?.data?.message || err?.message || "Failed to initiate payment.";
      setError(msg);
      setProcessing(false);
    }
  }

  const backToHome = () => navigate("/");

  // Small util to compute days (non-invasive)
  const computeDays = (sIso, eIso) => {
    try {
      const s = new Date(sIso);
      const e = new Date(eIso);
      const diff = Math.ceil((e.setHours(0, 0, 0, 0) - s.setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24));
      return diff > 0 ? diff : 1;
    } catch {
      return "-";
    }
  };

  // ---------- UI ----------
  return (
    <div className="container my-5">
      <style>{`
        .confirm-card {
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 18px 40px rgba(10,20,40,0.06);
          border: 0;
        }
        .confirm-head {
          padding: 22px 28px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }
        .confirm-title { margin: 0; font-weight: 800; font-size: 20px; color: #0b2540; }
        .confirm-sub { color: #6b7280; font-size: 13px; }

        .status-badge {
          padding: 8px 12px;
          border-radius: 999px;
          font-weight: 700;
          font-size: 13px;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .status-active { background: linear-gradient(90deg,#16a34a,#059669); color: #fff; }
        .status-pending { background: linear-gradient(90deg,#fbbf24,#f97316); color: #111; }
        .status-other  { background: #e6eef8; color: #0b63a6; }

        .confirm-body { padding: 18px 22px 26px; background: white; display: grid; grid-template-columns: 1fr 360px; gap: 20px; align-items: start; }
        @media (max-width: 975px) {
          .confirm-body { grid-template-columns: 1fr; }
        }

        .car-preview {
          border-radius: 10px;
          overflow: hidden;
          background: linear-gradient(180deg,#f7fbff,#ffffff);
          display: flex;
          gap: 18px;
          padding: 18px;
          align-items: center;
        }
        .car-thumb {
          width: 48%;
          min-height: 160px;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border-radius: 8px;
          background: linear-gradient(180deg,#fff,#f3f6fb);
        }
        .car-thumb img { width: 100%; height: 100%; object-fit: contain; transition: transform 360ms ease; }
        .car-thumb:hover img { transform: scale(1.02); }

        .car-info { width: 52%; display: flex; flex-direction: column; gap: 6px; }
        .car-name { font-weight: 800; font-size: 18px; color: #071225; }
        .car-meta { color: #6b7280; font-size: 13px; }

        .details-list dt { color: #6b7280; font-size: 13px; }
        .details-list dd { margin-left: 0; font-weight: 700; color: #071225; }

        .actions { display:flex; gap: 12px; align-items:center; margin-top: 12px; }
        .btn-primary-strong { background: linear-gradient(90deg,#2563eb,#1e40af); border: none; color: white; box-shadow: 0 10px 30px rgba(30,64,175,0.12); border-radius: 10px; padding: 10px 16px; font-weight: 700; }
        .btn-muted { border-radius: 10px; padding: 10px 14px; border: 1px solid rgba(10,20,40,0.06); background: white; }

        .side-card { border-radius: 12px; padding: 16px; background: linear-gradient(180deg,#ffffff,#fbfdff); border: 1px solid rgba(10,20,40,0.03); box-shadow: 0 12px 30px rgba(8,20,40,0.03); }
        .side-row { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom: 10px; }
        .side-label { color: #6b7280; font-size: 13px; }
        .side-value { font-weight: 800; font-size: 18px; color: #0b63a6; }

        .note { color: #6b7280; font-size: 13px; margin-top: 10px; }
        .alert-success, .alert-danger { border-radius: 10px; padding: 10px 14px; margin-top: 12px; }
      `}</style>

      <div className="card confirm-card mx-auto" style={{ maxWidth: 1100 }}>
        <div className="confirm-head">
          <div>
            <h4 className="confirm-title">Booking Confirmation</h4>
            <div className="confirm-sub">Review your booking details and complete payment to confirm</div>
          </div>

          <div style={{ textAlign: "right" }}>
            <div style={{ marginBottom: 6, color: "#6b7280", fontSize: 13 }}>Status</div>
            <div>
              <span
                className={`status-badge ${
                  booking?.status === "ACTIVE" ? "status-active" : booking?.status === "PENDING_APPROVAL" ? "status-pending" : "status-other"
                }`}
                aria-live="polite"
              >
                {booking?.status || "UNKNOWN"}
              </span>
            </div>
          </div>
        </div>

        <div className="confirm-body">
          {/* LEFT: booking + car preview */}
          <div>
            {!booking ? (
              <div style={{ padding: 18 }}>
                <p style={{ color: "#6b7280" }}>{message}</p>
                <div style={{ display: "flex", gap: 10 }}>
                  <button className="btn-primary-strong" onClick={() => navigate("/bookings")}>My Bookings</button>
                  <button className="btn-muted" onClick={backToHome}>Home</button>
                </div>
              </div>
            ) : (
              <>
                <div className="car-preview" role="region" aria-label="Car preview">
                  <div className="car-thumb" aria-hidden="true">
                    <img
                      src={booking.car?.imageUrl || booking.car?.image || "https://via.placeholder.com/800x450?text=No+Image"}
                      alt={`${booking.car?.brand || ""} ${booking.car?.model || ""}`}
                    />
                  </div>

                  <div className="car-info">
                    <div className="car-name">{booking.car?.brand} {booking.car?.model}</div>
                    <div className="car-meta">{booking.car?.carType || ""} · {booking.car?.year || ""} · {booking.car?.location || ""}</div>

                    <dl className="row details-list" style={{ marginTop: 10 }}>
                      <dt className="col-4">From</dt>
                      <dd className="col-8">{booking.startDate || "-"}</dd>

                      <dt className="col-4">To</dt>
                      <dd className="col-8">{booking.endDate || "-"}</dd>

                      <dt className="col-4">Days</dt>
                      <dd className="col-8">{booking.startDate && booking.endDate ? computeDays(booking.startDate, booking.endDate) : "-"}</dd>

                      <dt className="col-4">Total</dt>
                      <dd className="col-8">₹{booking.totalPrice ?? "0"}</dd>

                      <dt className="col-4">Payment</dt>
                      <dd className="col-8">{booking.paymentProvider ? `${booking.paymentProvider} (${booking.paymentId || "—"})` : "Not paid"}</dd>
                    </dl>

                    <div className="actions" aria-hidden={processing}>
                      <button
                        className="btn-primary-strong"
                        onClick={handleRazorpayPay}
                        disabled={processing}
                        aria-disabled={processing}
                      >
                        {processing ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                            Processing...
                          </>
                        ) : (
                          "Pay with Razorpay"
                        )}
                      </button>

                      <button className="btn-muted" onClick={() => navigate("/bookings")}>My Bookings</button>
                    </div>

                    <div className="note" aria-live="polite">
                      You will be taken to Razorpay to complete the payment. After successful payment the booking will be moved to pending approval.
                    </div>

                    {message && <div className="alert alert-success" role="status">{message}</div>}
                    {error && <div className="alert alert-danger" role="alert">{error}</div>}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* RIGHT: compact summary */}
          <aside>
            <div className="side-card" role="complementary" aria-label="Booking summary">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <div style={{ color: "#6b7280", fontSize: 13 }}>Summary</div>
                <div style={{ color: "#6b7280", fontSize: 13 }}>Booking #{booking?.id ?? "—"}</div>
              </div>

              <div style={{ marginBottom: 10 }}>
                <div className="side-label">Car</div>
                <div className="side-value">{booking?.car?.brand} {booking?.car?.model}</div>
              </div>

              <div className="side-row">
                <div>
                  <div className="side-label">Dates</div>
                  <div style={{ fontWeight: 700 }}>{booking?.startDate ? booking.startDate : "—"} → {booking?.endDate ? booking.endDate : "—"}</div>
                </div>
              </div>

              <div className="side-row">
                <div>
                  <div className="side-label">Days</div>
                  <div style={{ fontWeight: 700 }}>{booking?.startDate && booking?.endDate ? computeDays(booking.startDate, booking.endDate) : "—"}</div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div className="side-label">Total</div>
                  <div className="side-value">₹{booking?.totalPrice ?? 0}</div>
                </div>
              </div>

              <div style={{ marginTop: 8 }}>
                <div className="side-label">Status</div>
                <div style={{ marginTop: 6 }}>
                  <span className={`badge ${booking?.status === "ACTIVE" ? "bg-success" : booking?.status === "PENDING_APPROVAL" ? "bg-warning text-dark" : "bg-secondary"}`}>
                    {booking?.status ?? "UNKNOWN"}
                  </span>
                </div>
              </div>

              <div style={{ marginTop: 12 }}>
                <button
                  className="btn btn-outline-primary w-100"
                  onClick={() => navigate("/")}
                  aria-label="Continue browsing cars"
                >
                  Continue browsing
                </button>
              </div>

              <div style={{ marginTop: 10, color: "#6b7280", fontSize: 13 }}>
                <div><strong>Note:</strong> Payment secures the booking but final confirmation requires admin approval.</div>
              </div>
            </div>

            <div style={{ height: 12 }} />

            <div className="side-card">
              <div style={{ color: "#6b7280", fontSize: 13, marginBottom: 8 }}>Need help?</div>
              <div style={{ fontSize: 14, marginBottom: 8 }}>Contact support if you face any issue with booking or payment.</div>
              <a href="mailto:support@example.com" style={{ color: "#0d6efd", fontWeight: 700 }}>support@example.com</a>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
