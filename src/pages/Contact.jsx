import React, { useState } from "react";
import { useSelector } from "react-redux";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { Mail, Phone, MapPin, Clock, Send, MessageSquare } from "lucide-react";
import toast from "react-hot-toast";

export default function Contact() {
  const settings = useSelector((state) => state.menu.settings);

  // Form states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !subject || !message) {
      toast.error("Please fill in all fields");
      return;
    }

    setSending(true);
    try {
      // Save contact feedback message to Firestore collection: messages (asynchronously to avoid blocking redirection)
      addDoc(collection(db, "messages"), {
        name,
        email,
        subject,
        message,
        createdAt: serverTimestamp(),
      }).catch((err) => console.error("Firestore message save error:", err));

      // Prepare WhatsApp redirect (clean and format)
      let cleanPhone = (settings?.phone || "+91 84828 65983").replace(/[^0-9]/g, "");
      if (cleanPhone.length === 10) {
        cleanPhone = "91" + cleanPhone;
      }
      const waText = `📬 *New Contact Inquiry!*

👤 *Name:* ${name}
📧 *Email:* ${email}
📝 *Subject:* ${subject}

💬 *Message:*
${message}`;
      const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waText)}`;

      // Redirect the current window to WhatsApp (avoids browser popup blocker after async Firestore call)
      window.location.href = waUrl;

      toast.success("Message saved and redirecting to WhatsApp...");
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (err) {
      console.error("Error submitting contact message:", err);
      toast.error("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 font-inter">
      {/* Page Header */}
      <div className="text-center max-w-xl mx-auto mb-12">
        <span className="text-primary font-bold text-xs uppercase tracking-widest font-poppins">Get in touch</span>
        <h1 className="text-3xl md:text-4xl font-black font-poppins text-charcoal mt-1">Contact Us</h1>
        <div className="w-16 h-1 bg-primary mx-auto mt-3 rounded-full" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12 items-start">
        {/* Contact Info Panels & Map */}
        <div className="space-y-6">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-primary font-bold">
                <MapPin size={18} />
                <span className="text-xs uppercase tracking-wider font-poppins">Address</span>
              </div>
              <p className="text-xs text-gray-500 font-medium leading-relaxed">
                {settings?.address || "Near IDBI Bank, Umbraj, Maharashtra - 415109"}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-primary font-bold">
                <Phone size={18} />
                <span className="text-xs uppercase tracking-wider font-poppins">Phone Call</span>
              </div>
              <p className="text-xs text-gray-500 font-medium">
                {settings?.phone || "+91 84828 65983"}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-primary font-bold">
                <Mail size={18} />
                <span className="text-xs uppercase tracking-wider font-poppins">Email Inbox</span>
              </div>
              <p className="text-xs text-gray-500 font-medium truncate">
                {settings?.email || "orders@chrexascafe.com"}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-primary font-bold">
                <Clock size={18} />
                <span className="text-xs uppercase tracking-wider font-poppins">Open Hours</span>
              </div>
              <p className="text-xs text-gray-500 font-medium">
                Monday - Sunday <br />
                09:00 AM - 10:00 PM
              </p>
            </div>
          </div>

          {/* Embedded Map */}
          <div className="rounded-3xl overflow-hidden shadow-sm border border-gray-100 h-[280px] sm:h-[320px]">
            <iframe
              src={
                settings?.googleMapsEmbedUrl ||
                "https://maps.google.com/maps?q=CHREXAS+Cafe+Umbraj&output=embed"
              }
              title="CHrexas Cafe Location Map"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        {/* Feedback / Form panel */}
        <div className="bg-white border border-gray-100 rounded-3xl p-6 md:p-8 shadow-sm space-y-6">
          <div className="space-y-1 border-b pb-3 mb-2 flex items-center space-x-2 text-charcoal">
            <MessageSquare size={20} className="text-primary" />
            <h3 className="font-bold font-poppins text-base">Send Us A Message</h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Your Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal font-medium"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Your Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. john@example.com"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal font-medium"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Subject *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Feedback, Food Query, Catering..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-primary text-charcoal font-medium"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Message *</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your feedback details here..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs focus:outline-none focus:border-primary text-charcoal font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-3.5 rounded-xl transition duration-300 shadow shadow-primary/10 text-center text-xs flex items-center justify-center space-x-2"
            >
              {sending ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Send size={14} />
                  <span>Send Message</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
