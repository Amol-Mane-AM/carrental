// src/Pages/BookCar.jsx
import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../Utils/axiosInstance";

// today's date in YYYY-MM-DD
const todayIso = (() => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
})();

function calcDaysInclusive(startIso, endIso) {
  try {
    const s = new Date(startIso);
    const e = new Date(endIso);
    const s0 = new Date(s.getFullYear(), s.getMonth(), s.getDate());
    const e0 = new Date(e.getFullYear(), e.getMonth(), e.getDate());
    const diffMs = e0.getTime() - s0.getTime();
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return days;
  } catch {
    return 0;
  }
}

export default function BookCar() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [car, setCar] = useState(null);
  const [loading, setLoading] = useState(true);

  // Require explicit selection from user (no default dates)
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [totalPrice, setTotalPrice] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [blockingBookings, setBlockingBookings] = useState([]);

  // keep ref for image container in case we want small parallax later
  const imgWrapRef = useRef(null);

  // ---- fetch car with optional cache buster ----
  const fetchCar = async (opts = { cacheBuster: true }) => {
    setLoading(true);
    setError("");
    try {
      const qs = opts.cacheBuster ? `?t=${Date.now()}` : "";
      const res = await axiosInstance.get(`/getcars/get/${id}${qs}`);
      setCar(res.data);
    } catch (err) {
      console.error("Failed to fetch car:", err);
      setError("Failed to load car details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    (async function load() {
      await fetchCar({ cacheBuster: true });
    })();
    return () => (mounted = false);
  }, [id]);

  // recompute price whenever dates or car change
  useEffect(() => {
    if (!car || !startDate || !endDate) {
      setTotalPrice(0);
      return;
    }
    const days = calcDaysInclusive(startDate, endDate);
    if (days <= 0) {
      setTotalPrice(0);
      return;
    }
    const price = days * (Number(car.rentPerDay ?? 0));
    setTotalPrice(price);
  }, [car, startDate, endDate]);

  // call backend availability endpoint when dates are chosen
  useEffect(() => {
    if (!car || !startDate || !endDate) {
      setBlockingBookings([]);
      return;
    }
    (async function check() {
      try {
        const resp = await axiosInstance.get(`/booking/availability/${car.id}`, {
          params: { startDate, endDate },
        });
        if (resp && resp.data) {
          const { available, blockingBookings: blocks } = resp.data;
          setCar((prev) => ({ ...(prev || {}), available: !!available }));
          setBlockingBookings(Array.isArray(blocks) ? blocks : []);
          setInfoMsg("");
        }
      } catch (err) {
        console.error("Availability check failed:", err);
        setInfoMsg("Could not verify availability right now — try again.");
        setBlockingBookings([]);
      }
    })();
  }, [car?.id, startDate, endDate]);

  const minEndDate =
    startDate &&
    new Date(new Date(startDate).getTime() + 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

  // block paste into date inputs to disallow pasted bad dates
  const preventPaste = (e) => {
    e.preventDefault();
  };

  const handleStartChange = (value) => {
    setError("");
    setInfoMsg("");
    setBlockingBookings([]);
    if (!value) {
      setStartDate("");
      setEndDate("");
      return;
    }
    try {
      const s = new Date(value);
      s.setHours(0, 0, 0, 0);
      const t = new Date(todayIso);
      t.setHours(0, 0, 0, 0);
      if (s < t) {
        setInfoMsg("Start date cannot be in the past. Please choose today or later.");
        return;
      }
    } catch {
      setInfoMsg("Invalid start date.");
      return;
    }
    setStartDate(value);
    setEndDate("");
  };

  const handleEndChange = (value) => {
    setError("");
    setInfoMsg("");
    setBlockingBookings([]);
    if (!value) {
      setEndDate("");
      return;
    }
    if (!startDate) {
      setInfoMsg("Please select start date first.");
      return;
    }
    try {
      const e = new Date(value);
      e.setHours(0, 0, 0, 0);
      const min = new Date(minEndDate || todayIso);
      min.setHours(0, 0, 0, 0);
      if (e < min) {
        setInfoMsg("End date must be at least one day after the chosen start date.");
        return;
      }
    } catch {
      setInfoMsg("Invalid end date.");
      return;
    }
    setEndDate(value);
  };

  async function handleBooking() {
    setError("");
    setInfoMsg("");

    if (!car) {
      setError("Car information is missing.");
      return;
    }
    if (car.available === false) {
      setError("This car is currently unavailable for the selected dates.");
      return;
    }

    const user = JSON.parse(localStorage.getItem("user") || "null");
    const jwt = localStorage.getItem("jwt");
    if (!user || !user.id || !jwt) {
      navigate(`/login?redirect=${encodeURIComponent(`/book/${id}`)}`);
      return;
    }

    if (!startDate || !endDate) {
      setError("Please select both start and end dates.");
      return;
    }
    const s = new Date(startDate);
    const e = new Date(endDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    s.setHours(0, 0, 0, 0);

    if (s < today) {
      setError("Start date cannot be in the past.");
      return;
    }
    if (e <= s) {
      setError("End date must be after start date.");
      return;
    }

    setSubmitting(true);
    try {
      const resp = await axiosInstance.post(
        `/booking/rent/${user.id}/${car.id}`,
        null,
        { params: { startDate, endDate } }
      );

      const bookingFromServer = resp?.data;
      const booking = bookingFromServer && bookingFromServer.id
        ? bookingFromServer
        : {
            id: bookingFromServer?.id || null,
            car,
            startDate,
            endDate,
            totalPrice,
            status: bookingFromServer?.status || "PENDING_APPROVAL",
          };

      // Refresh car after booking to pick up server-side changes
      await fetchCar({ cacheBuster: true });

      setInfoMsg("Booking created — redirecting to confirmation...");
      setTimeout(() => navigate("/booking-confirmation", { state: { booking } }), 300);
    } catch (err) {
      console.error("Booking error:", err);
      const msg =
        err?.response?.data?.message ||
        (typeof err?.response?.data === "string" ? err.response.data : null) ||
        err.message ||
        "Failed to create booking. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  const daysCount = startDate && endDate ? Math.max(0, calcDaysInclusive(startDate, endDate)) : 0;
  const disabledConfirm = submitting || !startDate || !endDate || car?.available === false || daysCount <= 0;

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status" aria-hidden="true" />
      </div>
    );
  }

  if (!car) {
    return <div className="container py-5 text-center text-danger">Car not found.</div>;
  }

  // ---------------------------
  // UI only: contained professional image and layout
  // ---------------------------
  return (
    <div className="container my-5">
      <style>{`
        :root {
          --card-radius: 12px;
          --muted: #6b7280;
          --accent: #059669;
          --surface: #fbfdff;
          --shadow-1: 0 8px 30px rgba(2,6,23,0.06);
        }

        .pcard {
          border-radius: var(--card-radius);
          overflow: visible;
          border: 0;
          box-shadow: var(--shadow-1);
        }

        /* IMAGE COLUMN: contain image so it never flows out */
        .image-area {
          background: linear-gradient(180deg, rgba(10,20,40,0.02), rgba(10,20,40,0.01));
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 320px;
          padding: 18px;
        }

        /* container that hides overflow so scaled image won't escape */
        .image-clip {
          width: 100%;
          height: 100%;
          max-height: 420px;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          border-radius: 10px;
        }

        /* The actual image: object-fit: contain keeps it fully visible */
        .car-image {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain; /* IMPORTANT - keep full car visible */
          transition: transform 420ms cubic-bezier(.2,.9,.2,1), filter 260ms;
          transform-origin: center;
          filter: drop-shadow(0 20px 40px rgba(4,10,30,0.08));
        }

        /* gentle lift on hover, but because of image-clip it won't overflow */
        .image-clip:hover .car-image {
          transform: scale(1.03) translateY(-4px);
        }

        .image-badge {
          position: absolute;
          left: 18px;
          bottom: 18px;
          padding: 8px 12px;
          border-radius: 999px;
          color: #fff;
          font-weight: 700;
          font-size: 13px;
          box-shadow: 0 10px 30px rgba(2,6,23,0.07);
        }
        .image-badge.available { background: linear-gradient(90deg,#16a34a,#059669); }
        .image-badge.unavailable { background: linear-gradient(90deg,#ef4444,#dc2626); }

        .car-meta { padding: 20px; }
        .car-title { font-size: 22px; font-weight: 700; margin-bottom: 6px; color: #071225; }
        .car-sub { color: var(--muted); font-size: 14px; margin-bottom: 6px; }

        .booking-panel {
          background: var(--surface);
          border-radius: 10px;
          padding: 16px;
          border: 1px solid rgba(10,20,50,0.03);
          box-shadow: 0 6px 20px rgba(2,6,23,0.03);
        }

        .input-hint {
          font-size: 12px; color: var(--muted); margin-top: 6px;
        }

        .btn-confirm {
          background: linear-gradient(90deg,#16a34a,#059669);
          border: none;
          color: #fff;
          font-weight: 700;
          box-shadow: 0 12px 30px rgba(5,150,105,0.12);
          border-radius: 8px;
        }

        .btn-cancel {
          border-radius: 8px;
        }

        .summary-card {
          border-radius: 10px;
          padding: 16px;
          background: var(--surface);
          border: 1px solid rgba(10,20,50,0.03);
          box-shadow: 0 10px 30px rgba(2,6,23,0.04);
        }

        .summary-price { font-size: 20px; font-weight: 800; color: #0b63a6; margin-top: 6px; }

        /* small screens tweaks */
        @media (max-width: 991px) {
          .image-clip { max-height: 260px; }
          .car-title { font-size: 18px; }
        }
      `}</style>

      <div className="row gx-4">
        {/* left: image + booking controls */}
        <div className="col-12 col-lg-8">
          <div className="card pcard mb-4">
            <div className="row g-0 align-items-stretch">
              <div className="col-md-6 position-relative">
                <div className="image-area">
                  <div className="image-clip" ref={imgWrapRef}>
                    <img
                      src={car.imageUrl || car.image || "https://via.placeholder.com/1000x600?text=No+Image"}
                      alt={`${car.brand} ${car.model}`}
                      className="car-image"
                      loading="lazy"
                    />
                  </div>
                  <div style={{ position: "absolute", left: 18, top: 18 }}>
                    <div style={{ background: "rgba(255,255,255,0.9)", padding: "6px 10px", borderRadius: 999, fontWeight: 700 }}>
                      {car.carType || "Vehicle"}
                    </div>
                  </div>
                  <div style={{ position: "absolute", left: 18, bottom: 18 }}>
                    <div className={`image-badge ${car.available ? "available" : "unavailable"}`}>
                      {car.available ? "Available" : "Unavailable"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-md-6 d-flex flex-column">
                <div className="car-meta">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <div className="car-title">{car.brand} {car.model}</div>
                      <div className="car-sub">{car.carType || "—"} · {car.year || "—"}</div>
                      <div className="car-sub">Location: {car.location || "N/A"}</div>
                    </div>

                    <div className="text-end">
                      <div style={{ fontSize: 20, fontWeight: 800, color: "#059669" }}>₹{car.rentPerDay ?? 0}/day</div>
                      <div style={{ color: "var(--muted)", fontSize: 12 }}>Instant pricing</div>
                    </div>
                  </div>

                  <hr />

                  <div className="booking-panel">
                    <div className="row g-2 align-items-end">
                      <div className="col-12 col-sm-6">
                        <label className="form-label small mb-1">Start date</label>
                        <div className="input-group">
                          <span className="input-group-text" style={{ background: "#fff", borderRight: 0 }}>
                            📅
                          </span>
                          <input
                            type="date"
                            className="form-control"
                            value={startDate}
                            min={todayIso}
                            onChange={(e) => handleStartChange(e.target.value)}
                            onPaste={preventPaste}
                          />
                        </div>
                        <div className="input-hint">Pick when you want to start</div>
                      </div>

                      <div className="col-12 col-sm-6">
                        <label className="form-label small mb-1">End date</label>
                        <div className="input-group">
                          <span className="input-group-text" style={{ background: "#fff", borderRight: 0 }}>
                            📅
                          </span>
                          <input
                            type="date"
                            className="form-control"
                            value={endDate}
                            min={minEndDate || todayIso}
                            onChange={(e) => handleEndChange(e.target.value)}
                            disabled={!startDate}
                            onPaste={preventPaste}
                          />
                        </div>
                        <div className="input-hint">{!startDate ? "Select start date first" : "At least one day after start"}</div>
                      </div>
                    </div>

                    <div className="row mt-3">
                      <div className="col-6">
                        <small className="text-muted">Days</small>
                        <div className="fw-semibold">{daysCount > 0 ? daysCount : "—"}</div>
                      </div>
                      <div className="col-6 text-end">
                        <small className="text-muted">Total</small>
                        <div className="h6 text-primary fw-bold">₹{totalPrice}</div>
                      </div>
                    </div>

                    {infoMsg && <div className="mt-3 alert alert-info py-2 small">{infoMsg}</div>}
                    {error && <div className="mt-3 alert alert-danger py-2 small">{error}</div>}

                    {/* show blocking bookings when available === false for chosen dates */}
                    {blockingBookings && blockingBookings.length > 0 && (
                      <div className="mt-3 alert alert-warning small">
                        <strong>Conflict:</strong> The car is booked for these overlapping reservations:
                        <ul className="mb-0 mt-2">
                          {blockingBookings.map((b) => (
                            <li key={b.id || JSON.stringify(b)}>
                              {b.user?.fullname ? b.user.fullname : "User"} — {b.startDate} → {b.endDate} {b.status ? `(${b.status})` : ""}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="d-flex gap-2 mt-3">
                      <button
                        className="btn btn-confirm flex-grow-1"
                        onClick={handleBooking}
                        disabled={disabledConfirm}
                      >
                        {submitting ? "Booking..." : "Confirm Booking"}
                      </button>

                      <button
                        className="btn btn-outline-secondary btn-cancel"
                        onClick={() => navigate(-1)}
                        disabled={submitting}
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="mt-3 small text-muted">
                      <strong>Note:</strong> Booking is subject to availability & admin approval.
                    </div>
                  </div>
                </div>

                <div className="p-3 mt-auto" style={{ borderTop: "1px solid rgba(10,20,50,0.03)" }}>
                  <div className="small text-muted">
                    <div style={{ fontWeight: 700 }}>Extras</div>
                    <div>Free pickup at selected locations · 24/7 support</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card shadow-sm p-3">
            <h6 className="mb-2">Booking policy</h6>
            <ul className="small mb-0">
              <li>Start date must be today or later.</li>
              <li>End date must be at least one day after start.</li>
              <li>Bookings require payment & admin approval.</li>
            </ul>
          </div>
        </div>

        {/* RIGHT: summary */}
        <div className="col-12 col-lg-4">
          <div style={{ position: "sticky", top: 24 }}>
            <div className="summary-card mb-3">
              <h6 className="mb-2">Your summary</h6>
              <div className="small text-muted">Car</div>
              <div className="fw-semibold mb-2">{car.brand} {car.model}</div>

              <div className="small text-muted">Dates</div>
              <div className="mb-2">{startDate ? startDate : "—"} → {endDate ? endDate : "—"}</div>
              <div className="text-muted small mb-2">{daysCount > 0 ? `${daysCount} day(s)` : "—"}</div>

              <div className="small text-muted">Price</div>
              <div className="summary-price mb-2">₹{totalPrice}</div>

              <div className="small text-muted">Status</div>
              <div className="mb-3"><span className={`badge ${car.available ? "bg-success" : "bg-danger"}`}>{car.available ? "Available" : "Unavailable"}</span></div>

              <button
                className="btn btn-primary w-100"
                onClick={handleBooking}
                disabled={disabledConfirm}
              >
                {submitting ? "Booking..." : "Proceed to Confirm"}
              </button>

              <div className="mt-3 small text-muted">
                Complete booking to proceed to payment and confirmation steps.
              </div>
            </div>

            <div className="card shadow-sm p-3">
              <h6 className="mb-2">Need help?</h6>
              <p className="small text-muted mb-1">Contact support if you face any issue with booking or payment.</p>
              <a href="mailto:support@example.com" className="small">support@example.com</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
