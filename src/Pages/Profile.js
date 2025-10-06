// src/Pages/Profile.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../Utils/axiosInstance";

export default function Profile() {
  const navigate = useNavigate();
  const jwt = localStorage.getItem("jwt");
  const storedUser = JSON.parse(localStorage.getItem("user") || "null");
  const userId = storedUser?.id || localStorage.getItem("userId");

  const [profile, setProfile] = useState(storedUser || null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const [theme, setTheme] = useState(() => localStorage.getItem("uiTheme") || "light");

  // New: modal state to show car details inline (avoids navigating to a missing route)
  const [carModalOpen, setCarModalOpen] = useState(false);
  const [modalCar, setModalCar] = useState(null);

  useEffect(() => {
    if (!userId || !jwt) {
      navigate("/login");
      return;
    }

    let mounted = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const userResp = await axiosInstance.get(`/users/${userId}`);
        if (mounted) setProfile(userResp.data || storedUser || null);
      } catch (err) {
        console.error("Failed to fetch profile:", err);
        if (mounted && storedUser) setProfile(storedUser);
        setError("⚠️ Failed to load full profile. Showing cached info.");
      }

      try {
        const resB = await axiosInstance.get(`/booking/user/${userId}`);
        if (mounted) setBookings(Array.isArray(resB.data) ? resB.data : []);
      } catch (err) {
        console.error("Failed to fetch bookings:", err);
        if (mounted) setBookings([]);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => (mounted = false);
  }, [jwt, userId, navigate]);

  useEffect(() => {
    localStorage.setItem("uiTheme", theme);
  }, [theme]);

  const logout = () => {
    localStorage.removeItem("jwt");
    localStorage.removeItem("user");
    localStorage.removeItem("userId");
    // keep existing navigation behavior but if you want home replace with navigate("/")
    navigate("/login");
  };

  const handleCancel = async (bookingId) => {
    if (!window.confirm("Cancel booking?")) return;
    setActionLoading(true);
    try {
      const res = await axiosInstance.put(`/booking/cancel/${userId}/${bookingId}`);
      const updated = res?.data;
      if (updated && updated.id) {
        setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      } else {
        const r = await axiosInstance.get(`/booking/user/${userId}`);
        setBookings(r.data || []);
      }
      alert("Booking cancelled ✅");
    } catch (err) {
      console.error("Cancel failed:", err);
      alert(err?.response?.data?.message || "Cancel failed ❌");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReturn = async (bookingId) => {
    if (!window.confirm("Return car now?")) return;
    setActionLoading(true);
    try {
      await axiosInstance.put(`/booking/return/${bookingId}`);
      const r = await axiosInstance.get(`/booking/user/${userId}`);
      setBookings(r.data || []);
      alert("Car returned 🚗✅");
    } catch (err) {
      console.error("Return failed:", err);
      alert(err?.response?.data?.message || "Return failed ❌");
    } finally {
      setActionLoading(false);
    }
  };

  const activeCount = bookings.filter((b) => b.status === "ACTIVE").length;
  const pendingCount = bookings.filter((b) => b.status === "PENDING_APPROVAL").length;
  const cancelledCount = bookings.filter((b) => b.status === "CANCELLED").length;

  const formatMemberSince = (iso) => {
    if (!iso) return "N/A";
    try {
      return new Date(iso).toLocaleDateString();
    } catch {
      return "N/A";
    }
  };

  // Car modal helpers
  const openCarModal = (car) => {
    setModalCar(car || null);
    setCarModalOpen(true);
  };
  const closeCarModal = () => {
    setCarModalOpen(false);
    setModalCar(null);
  };

  // Keep loading / profile availability checks as before
  if (loading) return <div className="p-6 text-center">⏳ Loading profile...</div>;
  if (!profile) return <div className="p-6 text-center text-danger">❌ Profile not available</div>;

  const isDark = theme === "dark";
  const cardBg = isDark ? "#1f2937" : "#ffffff";
  const textColor = isDark ? "#f9fafb" : "#111827";
  const muted = isDark ? "#9ca3af" : "#6b7280";

  return (
    <div className="container py-5" style={{ color: textColor }}>
      {/* Theme toggle */}
      <div className="d-flex justify-content-end mb-3">
        <div className="btn-group">
          <button
            className={`btn btn-sm ${theme === "light" ? "btn-primary" : "btn-outline-secondary"}`}
            onClick={() => setTheme("light")}
          >
            ☀ Light
          </button>
          <button
            className={`btn btn-sm ${theme === "dark" ? "btn-primary" : "btn-outline-secondary"}`}
            onClick={() => setTheme("dark")}
          >
            🌙 Dark
          </button>
        </div>
      </div>

      <div className="row g-4">
        {/* Profile Card */}
        <div className="col-md-4">
          <div
            className="card shadow-lg border-0 text-center"
            style={{ background: cardBg, borderRadius: 16 }}
          >
            <div className="card-body p-4">
              <img
                src={
                  profile?.avatarUrl ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    profile?.fullname || profile?.email || "User"
                  )}&background=60a5fa&color=fff&rounded=true`
                }
                alt="avatar"
                className="rounded-circle border border-4 border-primary"
                style={{ width: 120, height: 120, objectFit: "cover" }}
              />
              <h4 className="mt-3 fw-bold">{profile?.fullname || "User"}</h4>
              <small className="d-block text-muted">{profile?.email}</small>

              <hr />

              <p><b>Driving License:</b> {profile?.drivingLicenseNumber || "N/A"}</p>
              <p><b>Phone:</b> {profile?.phone || "N/A"}</p>
              <p><b>Member since:</b> {formatMemberSince(profile?.createdAt)}</p>

              <div className="d-grid gap-2 mt-3">
                {/* Removed Edit Profile and Change Password — only Logout button shown */}
                <button className="btn btn-danger" onClick={logout}>🚪 Logout</button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="col-md-8">
          {/* Stats */}
          <div className="d-flex gap-3 mb-4 text-center">
            <div className="flex-fill p-3 bg-success text-white rounded shadow-sm">
              <div>Active</div>
              <h4>{activeCount}</h4>
            </div>
            <div className="flex-fill p-3 bg-warning text-dark rounded shadow-sm">
              <div>Pending</div>
              <h4>{pendingCount}</h4>
            </div>
            <div className="flex-fill p-3 bg-danger text-white rounded shadow-sm">
              <div>Cancelled</div>
              <h4>{cancelledCount}</h4>
            </div>
          </div>

          {/* Bookings */}
          <div className="card shadow-sm border-0" style={{ background: cardBg, borderRadius: 16 }}>
            <div className="card-body">
              <h5 className="fw-bold mb-3">📌 My Bookings</h5>
              {error && <div className="alert alert-warning">{error}</div>}
              {bookings.length === 0 && <p className="text-muted">You have no bookings yet.</p>}

              <div className="row g-3">
                {bookings.map((b) => {
                  const statusClass =
                    b.status === "ACTIVE"
                      ? "badge bg-success"
                      : b.status === "PENDING_APPROVAL"
                      ? "badge bg-warning text-dark"
                      : "badge bg-secondary";

                  return (
                    <div key={b.id} className="col-12 col-md-6">
                      <div
                        className="card h-100 shadow-sm"
                        style={{ borderRadius: 12, overflow: "hidden" }}
                      >
                        <img
                          src={b.car?.imageUrl || b.car?.image || "https://via.placeholder.com/400x200"}
                          alt="car"
                          style={{ width: "100%", height: 160, objectFit: "cover" }}
                        />
                        <div className="card-body">
                          <h6 className="fw-bold">{b.car?.brand} {b.car?.model}</h6>
                          <span className={statusClass}>{b.status}</span>
                          <p className="text-muted small mt-2 mb-1">
                            From: {b.startDate}<br />To: {b.endDate}
                          </p>
                          <p className="fw-bold">₹{b.totalPrice}</p>
                          <div className="d-flex gap-2">
                            {b.status === "ACTIVE" && (
                              <button
                                className="btn btn-outline-success btn-sm"
                                onClick={() => handleReturn(b.id)}
                                disabled={actionLoading}
                              >
                                Return Car
                              </button>
                            )}
                            {(b.status === "ACTIVE" || b.status === "PENDING_APPROVAL") && (
                              <button
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => handleCancel(b.id)}
                                disabled={actionLoading}
                              >
                                Cancel
                              </button>
                            )}
                            {/* changed navigation to open an inline modal for reliable UX */}
                            <button
                              className="btn btn-outline-secondary btn-sm"
                              onClick={() => openCarModal(b.car)}
                            >
                              View Car
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Car Details Modal (simple, accessible) */}
      {carModalOpen && modalCar && (
        <>
          <div
            className="position-fixed inset-0 d-flex align-items-center justify-content-center"
            style={{ zIndex: 1200, background: "rgba(0,0,0,0.5)" }}
            onClick={(e) => {
              // click backdrop to close
              if (e.target === e.currentTarget) closeCarModal();
            }}
            aria-modal="true"
            role="dialog"
          >
            <div
              className="bg-white rounded shadow-lg"
              style={{
                width: "92%",
                maxWidth: 980,
                maxHeight: "86vh",
                overflow: "auto",
                borderRadius: 12,
                background: isDark ? "#0b1220" : "#fff",
                color: isDark ? "#e6eef8" : "#111827",
                padding: 18,
              }}
            >
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <h5 className="mb-0">{modalCar.brand} {modalCar.model}</h5>
                  <small className="text-muted">{modalCar.carType || "N/A"} • {modalCar.location || "N/A"}</small>
                </div>
                <div>
                  <button className="btn btn-sm btn-outline-secondary" onClick={closeCarModal}>Close</button>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <div style={{ borderRadius: 10, overflow: "hidden", background: "#f5f7fa" }}>
                    <img
                      src={modalCar.imageUrl || modalCar.image || "https://via.placeholder.com/800x450?text=No+Image"}
                      alt={`${modalCar.brand} ${modalCar.model}`}
                      style={{ width: "100%", height: 320, objectFit: "cover", display: "block" }}
                    />
                  </div>
                </div>

                <div className="col-md-6 d-flex flex-column">
                  <div className="mb-2">
                    <div><strong>Year:</strong> {modalCar.year || "N/A"}</div>
                    <div><strong>Rent / day:</strong> ₹{modalCar.rentPerDay ?? "N/A"}</div>
                    <div><strong>Available:</strong> {modalCar.available ? "Yes" : "No"}</div>
                    <div><strong>Registration:</strong> {modalCar.registrationNumber || "N/A"}</div>
                    <div><strong>Price Range:</strong> ₹{modalCar.minPrice ?? 0} - ₹{modalCar.maxPrice ?? 0}</div>
                  </div>

                  <div className="mt-auto d-flex gap-2">
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        // if user is not logged in, keep existing redirect behavior
                        if (!jwt) {
                          navigate(`/login?redirect=${encodeURIComponent(`/book/${modalCar.id}`)}`);
                        } else {
                          navigate(`/book/${modalCar.id}`);
                        }
                        closeCarModal();
                      }}
                      disabled={!modalCar.available}
                    >
                      {modalCar.available ? "Book this car" : "Not available"}
                    </button>

                    <button className="btn btn-outline-secondary" onClick={() => {
                      // go to car details page if you still want to navigate (but might 404)
                      // keep this optional; default behavior is to show modal details
                      // we keep it here but commented to avoid the 404 by default
                      // navigate(`/cars/${modalCar.id}`);
                      // closeCarModal();
                      // For safety show a friendly message instead of navigating:
                      alert("Detailed page not available — use the booking button to proceed.");
                    }}>
                      More details
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
