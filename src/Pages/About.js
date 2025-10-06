// src/Pages/About.jsx
import React from "react";

const About = () => {
  const theme = localStorage.getItem("uiTheme") || "light";
  const dark = theme === "dark";

  const bg = dark ? "#0a0f1c" : "#f9fafb";
  const cardBg = dark ? "#111827" : "#ffffff";
  const text = dark ? "#e5e7eb" : "#1f2937";
  const muted = dark ? "#9ca3af" : "#6b7280";
  const accent = dark ? "#3b82f6" : "#0d6efd";

  return (
    <div style={{ background: bg, color: text, minHeight: "80vh" }}>
      <style>{`
        .about-hero {
          padding: 80px 20px;
          text-align: center;
          background: linear-gradient(135deg, ${accent}, ${dark ? "#1e3a8a" : "#2563eb"});
          color: white;
        }
        .about-hero h1 { font-size: 2.5rem; font-weight: 800; margin-bottom: 12px; }
        .about-hero p { font-size: 1.1rem; max-width: 700px; margin: 0 auto; }
        .section-title { font-weight: 700; margin-bottom: 20px; }
        .card {
          background: ${cardBg};
          border-radius: 16px;
          box-shadow: 0 6px 18px rgba(0,0,0,0.08);
          padding: 24px;
          transition: transform .2s ease, box-shadow .2s ease;
        }
        .card:hover { transform: translateY(-6px); box-shadow: 0 10px 24px rgba(0,0,0,0.12); }
        .icon-circle {
          width: 56px; height: 56px; border-radius: 50%; background: ${accent};
          display: flex; align-items: center; justify-content: center;
          color: white; font-size: 1.5rem; margin-bottom: 16px;
        }
      `}</style>

      {/* Hero */}
      <section className="about-hero">
        <h1>About ITV Car Rental Services</h1>
        <p>
          Reliable cars, transparent pricing, and quick bookings. 
          At ITV Car Rental Services, we make every journey seamless and stress-free.
        </p>
      </section>

      <div className="container py-5">
        {/* Mission */}
        <div className="row mb-5">
          <div className="col-md-6 d-flex align-items-center">
            <img
              src="https://img.freepik.com/free-vector/car-sharing-concept-illustration_114360-8519.jpg"
              alt="Our mission"
              className="img-fluid rounded shadow-sm"
            />
          </div>
          <div className="col-md-6 d-flex flex-column justify-content-center mt-4 mt-md-0">
            <h2 className="section-title">🚗 Our Mission</h2>
            <p style={{ color: muted }}>
              Our mission is simple — to redefine car rentals by offering 
              <b> convenience, trust, and affordability</b>. Whether it’s a quick trip 
              around town or a long journey, ITV ensures you drive with peace of mind.
            </p>
          </div>
        </div>

        {/* Why Choose Us */}
        <h2 className="section-title text-center mb-4">✨ Why Choose ITV?</h2>
        <div className="row g-4 mb-5">
          <div className="col-md-4">
            <div className="card text-center h-100">
              <div className="icon-circle">💰</div>
              <h5>Transparent Pricing</h5>
              <p style={{ color: muted }}>
                No hidden costs, no surprises. Pay what you see and get the best value for money.
              </p>
            </div>
          </div>

          <div className="col-md-4">
            <div className="card text-center h-100">
              <div className="icon-circle">⚡</div>
              <h5>Quick & Easy Booking</h5>
              <p style={{ color: muted }}>
                Book your car in just a few clicks. Simple, fast, and hassle-free process.
              </p>
            </div>
          </div>

          <div className="col-md-4">
            <div className="card text-center h-100">
              <div className="icon-circle">🛡️</div>
              <h5>Trusted Service</h5>
              <p style={{ color: muted }}>
                100% reliable vehicles with customer-first support to keep you moving.
              </p>
            </div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center py-5">
          <h2 className="fw-bold">Ready to hit the road?</h2>
          <p style={{ color: muted, maxWidth: 600, margin: "12px auto" }}>
            Explore our wide range of cars and experience the future of car rental today.  
          </p>
          <a href="/user-dashboard" className="btn btn-primary btn-lg px-4 mt-2">
            Browse Cars 🚘
          </a>
        </div>
      </div>
    </div>
  );
};

export default About;
