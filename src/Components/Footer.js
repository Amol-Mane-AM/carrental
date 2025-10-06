// src/components/Footer.jsx
import React from "react";
import { Link } from "react-router-dom";

const Footer = () => {
  const theme = localStorage.getItem("uiTheme") || "light";
  const dark = theme === "dark";

  const bg = dark ? "#0a0f1c" : "#f8fafc";
  const cardBg = dark ? "#111827" : "#ffffff";
  const text = dark ? "#e5e7eb" : "#1f2937";
  const muted = dark ? "#9ca3af" : "#6b7280";
  const accent = dark ? "#3b82f6" : "#0d6efd";

  return (
    <footer
      className="site-footer"
      style={{
        background: bg,
        color: text,
        paddingTop: 56,
        paddingBottom: 32,
        marginTop: 60,
        borderTop: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}`,
      }}
    >
      <style>{`
        .footer-container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }
        .footer-heading { font-size: 1rem; font-weight: 600; margin-bottom: 12px; color: ${text}; }
        .footer-link { color: ${muted}; text-decoration: none; display: inline-block; margin-bottom: 6px; transition: color .2s ease; }
        .footer-link:hover { color: ${accent}; }
        .social-btn { display:inline-flex; align-items:center; justify-content:center; width:40px; height:40px; border-radius:50%; background:${dark ? "#1e293b" : "#f1f5f9"}; margin-right:10px; transition: all .2s ease; }
        .social-btn:hover { transform: translateY(-3px); box-shadow: 0 6px 14px rgba(0,0,0,0.15); }
        .brand-logo { width: 54px; height: 54px; border-radius: 12px; background:${accent}; display:flex; align-items:center; justify-content:center; font-size:1.25rem; font-weight:700; color:white; }
      `}</style>

      <div className="footer-container">
        <div className="row g-4">
          {/* Brand column */}
          <div className="col-12 col-md-4">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div className="brand-logo">ITV</div>
                <div>
                  <h4 style={{ margin: 0, fontWeight: 700, color: text }}>
                    ITV Car Rental Services
                  </h4>
                  <small style={{ color: muted }}>
                    Drive Anytime. Anywhere. Hassle-free.
                  </small>
                </div>
              </div>
              <p style={{ marginTop: 14, color: muted, maxWidth: 340 }}>
                Premium cars at transparent prices. Quick booking, smooth rides, 
                and customer-first service — we make your journeys smarter.
              </p>

              {/* Newsletter */}
              <div style={{ marginTop: 20 }}>
                <small style={{ color: muted, fontWeight: 500 }}>
                  Stay in the loop
                </small>
                <div className="d-flex mt-2" style={{ gap: 8 }}>
                  <input
                    aria-label="Email"
                    type="email"
                    placeholder="Enter your email"
                    style={{
                      flex: 1,
                      padding: "10px 14px",
                      borderRadius: 8,
                      border: `1px solid ${dark ? "#1f2937" : "#e5e7eb"}`,
                      background: dark ? "#0f172a" : "#fff",
                      color: text,
                      fontSize: 14,
                    }}
                  />
                  <button className="btn btn-primary btn-sm px-3">
                    Subscribe
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="col-6 col-md-2">
            <h6 className="footer-heading">Quick Links</h6>
            <div className="d-flex flex-column">
              <Link to="/" className="footer-link">Home</Link>
              <Link to="/user-dashboard" className="footer-link">Dashboard</Link>
              <Link to="/bookings" className="footer-link">My Bookings</Link>
              <Link to="/profile" className="footer-link">Profile</Link>
              
            </div>
          </div>

          {/* Resources */}
          <div className="col-6 col-md-2">
            <h6 className="footer-heading">Resources</h6>
            <div className="d-flex flex-column">
              <a href="/terms" className="footer-link">Terms</a>
              <a href="/privacy" className="footer-link">Privacy</a>
              <a href="/support" className="footer-link">Support</a>
              <a href="/faq" className="footer-link">FAQ</a>
            </div>
          </div>

          {/* Contact */}
          <div className="col-12 col-md-4">
            <h6 className="footer-heading">Contact</h6>
            <p style={{ marginBottom: 12, color: muted }}>
              123 Rental Street, Mumbai<br />
              support@itvcarrental.com<br />
              +91 98765 43210
            </p>

            <div style={{ display: "flex", alignItems: "center", marginBottom: 12 }}>
              <a className="social-btn" href="https://twitter.com" target="_blank" rel="noreferrer">
                <i className="bi bi-twitter" style={{ color: accent }}></i>
              </a>
              <a className="social-btn" href="https://facebook.com" target="_blank" rel="noreferrer">
                <i className="bi bi-facebook" style={{ color: accent }}></i>
              </a>
              <a className="social-btn" href="https://instagram.com" target="_blank" rel="noreferrer">
                <i className="bi bi-instagram" style={{ color: accent }}></i>
              </a>
            </div>

            <small style={{ color: muted }}>
              © {new Date().getFullYear()} ITV Car Rental Services. All rights reserved.
            </small>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
