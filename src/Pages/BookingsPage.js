// src/Pages/BookingsPage.jsx
import React, { useEffect, useState } from "react";
import axiosInstance from "../Utils/axiosInstance"; // unchanged logic
import { useNavigate } from "react-router-dom";

const BookingsPage = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const [previewBooking, setPreviewBooking] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const jwt = localStorage.getItem("jwt");
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const userId = user?.id;

  // Theme (presentation only)
  const [theme, setTheme] = useState(() => localStorage.getItem("uiTheme") || "light");

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "uiTheme") {
        setTheme(e.newValue || "light");
      }
    };
    window.addEventListener("storage", onStorage);

    const poll = setInterval(() => {
      const t = localStorage.getItem("uiTheme") || "light";
      if (t !== theme) setTheme(t);
    }, 400);

    return () => {
      window.removeEventListener("storage", onStorage);
      clearInterval(poll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ensure body background follows theme
  useEffect(() => {
    const dark = "#071225";
    const light = "#ffffff";
    const prev = document.body.style.background;
    const prevColor = document.body.style.color;
    document.body.style.background = theme === "dark" ? dark : light;
    document.body.style.color = theme === "dark" ? "#e6eef8" : "#111827";
    document.body.style.transition = "background-color 220ms ease, color 220ms ease";
    return () => {
      document.body.style.background = prev || "";
      document.body.style.color = prevColor || "";
    };
  }, [theme]);

  // Helper for date display
  const fmt = (iso) => {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleDateString("en-IN");
    } catch {
      return iso;
    }
  };

  // Fetch bookings
  const fetchBookings = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axiosInstance.get(`/booking/user/${userId}`, {
        headers: { Authorization: `Bearer ${jwt}` },
      });
      setBookings(res.data || []);
    } catch (err) {
      console.error("Failed to fetch bookings:", err?.response ?? err);
      if (err?.response?.status === 401) {
        navigate("/login");
        return;
      }
      const serverMsg = err?.response?.data?.message;
      setError(serverMsg || "Failed to fetch bookings.");
    } finally {
      setLoading(false);
    }
  };

  // Cancel booking
  const handleCancel = async (booking) => {
    if (!booking) return;
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;

    setCancellingId(booking.id);
    try {
      const resp = await axiosInstance.put(
        `/booking/cancel/${userId}/${booking.id}`,
        {},
        { headers: { Authorization: `Bearer ${jwt}` } }
      );

      const updatedBooking = resp?.data;
      if (updatedBooking && updatedBooking.id) {
        // 🆕 Mark refund pending if payment was SUCCESS
        let enriched = { ...updatedBooking };
        if (updatedBooking?.paymentStatus === "SUCCESS") {
          enriched.refundPending = true;
        }

        setBookings((prev) =>
          prev.map((b) => (b.id === enriched.id ? enriched : b))
        );

        // 🆕 Refund-specific message
        if (updatedBooking?.paymentStatus === "SUCCESS") {
          alert(
            "Booking cancelled successfully! Your refund (with 20% deduction) will be processed within 2 business days."
          );
        } else {
          alert("Booking cancelled successfully!");
        }
      } else {
        await fetchBookings();
      }

      const carId = updatedBooking?.car?.id ?? booking.car?.id;
      if (carId) {
        try {
          await axiosInstance.get(`/getcars/get/${carId}`);
        } catch (carErr) {
          console.warn("Failed to refresh car:", carErr);
        }
      }
    } catch (err) {
      console.error("Cancel failed response:", err?.response ?? err);
      if (err?.response) {
        alert(
          `Failed to cancel booking: ${err.response.data?.message || err.message}`
        );
        if (err.response.status === 401) navigate("/login");
      } else {
        alert("Failed to cancel booking. Please try again.");
      }
    } finally {
      setCancellingId(null);
    }
  };

  useEffect(() => {
    if (!userId || !jwt) {
      navigate("/login");
      return;
    }
    fetchBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, jwt]);

  // Preview modal
  const openPreview = (booking) => {
    setPreviewBooking(booking);
    setPreviewOpen(true);
  };
  const closePreview = () => {
    setPreviewOpen(false);
    setPreviewBooking(null);
  };

  // Theme variables
  const isDark = theme === "dark";
  const vars = {
    pageBg: isDark ? "#071225" : "#ffffff",
    cardBg: isDark ? "#0b1220" : "#ffffff",
    muted: isDark ? "#93a4b6" : "#6c757d",
    text: isDark ? "#e6eef8" : "#111827",
    accent: isDark ? "#60a5fa" : "#0d6efd",
    surface: isDark ? "#07182a" : "#f8fafc",
  };

  // Helper: whether cancel is allowed
  const canCancel = (status, startDateStr) => {
    if (!status) return false;
    if (status === "PENDING_PAYMENT" || status === "PENDING_APPROVAL") return true;
    if (status === "ACTIVE") {
      if (!startDateStr) return true;
      try {
        const start = new Date(startDateStr);
        const today = new Date();
        const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
        const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        return s > t;
      } catch {
        return false;
      }
    }
    return false;
  };

  return (
    <div style={{ minHeight: "80vh", paddingBottom: 48, background: vars.pageBg }}>
      <div className="container my-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h2 className="m-0" style={{ color: vars.text }}>My Bookings</h2>
          <small className="text-muted" style={{ color: vars.muted }}>
            {bookings.length} booking{bookings.length !== 1 ? "s" : ""}
          </small>
        </div>

        {bookings.length > 0 ? (
          <div className="row gy-4">
            {bookings.map((booking) => {
              // 🆕 Decide badge text
              let badgeText = booking.status;
              let badgeColor = "#6c757d";
              if (booking.refundPending) {
                badgeText = "REFUND PENDING";
                badgeColor = "#f87171"; // red-ish for refund
              } else if (booking.status === "ACTIVE") {
                badgeColor = "#38b000";
              } else if (booking.status === "PENDING_APPROVAL") {
                badgeColor = "#ffb703";
              } else if (booking.status === "PENDING_PAYMENT") {
                badgeColor = "#0d6efd";
              }

              return (
                <div key={booking.id} className="col-12 col-md-6 col-lg-4">
                  <div className="page-card shadow-sm">
                    <div className="card-body d-flex flex-column h-100">
                      <div className="card-img-box mb-3">
                        <img
                          src={
                            booking.car?.imageUrl ||
                            booking.car?.image ||
                            "https://via.placeholder.com/320x180?text=No+Image"
                          }
                          alt={`${booking.car?.brand} ${booking.car?.model}`}
                          style={{ width: "100%", height: 180, objectFit: "cover" }}
                        />
                      </div>
                      <h5 style={{ color: vars.text }}>
                        {booking.car?.brand} {booking.car?.model}
                      </h5>

                      <div style={{ marginTop: 12, marginBottom: 8 }}>
                        <div className="small muted"><strong>From:</strong> {fmt(booking.startDate)}</div>
                        <div className="small muted"><strong>To:</strong> {fmt(booking.endDate)}</div>
                        <div className="small muted"><strong>Total:</strong> ₹{booking.totalPrice ?? "—"}</div>
                      </div>

                      <div className="mt-auto d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <span
                          className="booking-badge"
                          style={{ background: badgeColor, color: "#fff" }}
                        >
                          {badgeText}
                        </span>

                        <div className="d-flex gap-2 flex-wrap">
                          <button
                            className="btn btn-light btn-sm"
                            onClick={() => openPreview(booking)}
                          >
                            Preview
                          </button>

                          {canCancel(booking.status, booking.startDate) && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleCancel(booking)}
                              disabled={cancellingId === booking.id}
                            >
                              {cancellingId === booking.id ? "Cancelling..." : "Cancel"}
                            </button>
                          )}
                        </div>
                      </div>

                      {booking.status === "PENDING_PAYMENT" && (
                        <div className="mt-3 small text-muted">
                          Your booking is awaiting payment. Please complete payment to confirm.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-5" style={{ color: vars.muted }}>
            <h5>You have no bookings yet.</h5>
            <p className="small">Browse cars and create your first booking.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingsPage;
