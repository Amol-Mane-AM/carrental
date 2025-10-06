// src/Pages/Faq.jsx
import React, { useState } from "react";

export default function FAQPage() {
  const faqs = [
    {
      q: "What is ITV Car Rental Services?",
      a: "ITV Car Rental Services is a self-drive car rental platform. You can browse cars, book online, pay securely, and pick up your car hassle-free.",
    },
    {
      q: "Who can book a car?",
      a: "Anyone above 18 years with a valid driving licence can book and drive.",
    },
    {
      q: "How do I book a car?",
      a: "Register or log in, choose your car and dates, complete payment online and wait for admin approval and pickup confirmation.",
    },
    {
      q: "Can I book multiple cars at once?",
      a: "No. You can have only one active booking at a time. If you already have an active or pending booking, you must complete or cancel it before booking again.",
    },
    {
      q: "What documents do I need at pickup?",
      a: "You must bring your driving licence and a valid photo ID (Aadhaar/Passport/Voter ID).",
    },
    {
      q: "What payment methods are accepted?",
      a: "We support Razorpay, so you can pay via UPI, debit/credit cards, and net banking.",
    },
    {
      q: "Is the price per hour or per day?",
      a: "Prices are per day. Even if you book for a few hours, the daily rate applies.",
    },
    {
      q: "Is fuel included in the price?",
      a: "No. Cars are provided with fuel, and you must return them with the same level.",
    },
    {
      q: "Can I cancel my booking?",
      a: "Yes, if your booking has not started yet. You cannot cancel after the rental start time.",
    },
    {
      q: "How does the refund work if I cancel?",
      a: "If you cancel before the rental start date after making payment, 80% of the amount will be refunded (20% cancellation fee). Refunds are processed within 2 business days back to your original payment method.",
    },
    {
      q: "Where do I collect the car?",
      a: "You can collect keys at our Katraj office (or your assigned pickup location after approval).",
    },
    {
      q: "What if I return the car late?",
      a: "Late return may attract additional charges based on extra rental days.",
    },
    {
      q: "What if the car is damaged during my rental?",
      a: "Any damage will be assessed, and repair costs may be deducted from your booking amount as per company policy.",
    },
    {
      q: "How can I contact support?",
      a: "Email: support@itvcarrental.com, Phone: +91 98765 43210, or visit the Support page in your dashboard.",
    },
    {
      q: "Is there roadside assistance available?",
      a: "Yes, roadside assistance is provided in case of emergencies. Call our support helpline.",
    },
  ];

  const [openIndex, setOpenIndex] = useState(null);
  const toggle = (i) => setOpenIndex(openIndex === i ? null : i);

  return (
    <div className="bg-gradient-to-b from-blue-50 to-white dark:from-slate-900 dark:to-slate-950 min-h-screen py-16 px-6">
      {/* Header */}
      <div className="max-w-4xl mx-auto text-center mb-12">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-blue-500 mb-4">
          {/* Inline SVG Icon */}
          <svg
            className="w-8 h-8 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6v.01M12 10a4 4 0 00-4 4h1.5a2.5 2.5 0 015 0c0 2-2 3-2 3m0 4h.01M12 2a10 10 0 110 20 10 10 0 010-20z"
            />
          </svg>
        </div>
        <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white">
          Frequently Asked Questions
        </h1>
        <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">
          Everything you need to know about booking, payments, pickups and
          support.
        </p>
      </div>

      {/* FAQ List */}
      <div className="max-w-3xl mx-auto space-y-4">
        {faqs.map((f, i) => (
          <div
            key={i}
            className={`rounded-xl border transition-all duration-300 ${
              openIndex === i
                ? "border-blue-500 shadow-lg bg-white dark:bg-slate-800"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            }`}
          >
            <button
              onClick={() => toggle(i)}
              className="w-full flex justify-between items-center px-6 py-5 text-left focus:outline-none"
            >
              <span className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                {f.q}
              </span>
              {/* Inline SVG for arrow */}
              <svg
                className={`w-6 h-6 text-slate-500 transform transition-transform ${
                  openIndex === i ? "rotate-180 text-blue-500" : ""
                }`}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>
            <div
              className={`overflow-hidden transition-all duration-300 ${
                openIndex === i ? "max-h-96" : "max-h-0"
              }`}
            >
              <div className="px-6 pb-5 text-slate-600 dark:text-slate-300">
                {f.a}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Contact Section */}
      <div className="max-w-3xl mx-auto mt-14 text-center">
        <div className="p-6 rounded-xl bg-blue-50 dark:bg-slate-800 shadow-sm">
          <p className="text-lg text-slate-700 dark:text-slate-200">
            <strong>Still have questions?</strong> Our support team is here to
            help.
          </p>
          <p className="mt-2 text-blue-600 dark:text-blue-400 font-medium">
            Email: support@itvcarrental.com • Call: +91 98765 43210
          </p>
        </div>
      </div>
    </div>
  );
}
