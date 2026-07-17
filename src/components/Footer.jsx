import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Phone, Mail, MapPin, MessageSquare } from "lucide-react";

export const Footer = () => {
  const settings = useSelector((state) => state.menu.settings);
  const currentYear = new Date().getFullYear();
  const [activeModal, setActiveModal] = useState(null);

  const closeModal = () => setActiveModal(null);

  // Settings fallbacks
  const address = settings?.address || "Near IDBI Bank, Umbraj, Maharashtra - 415109";
  const phone = settings?.phone || "+91 84828 65983";
  const email = settings?.email || "orders@chrexascafe.com";
  const tagline = settings?.tagline || "Fresh Food, Fast Delivery. Your neighborhood favorite cafe.";
  const igLink = settings?.socialLinks?.instagram || "https://instagram.com";
  const fbLink = settings?.socialLinks?.facebook || "https://facebook.com";
  const waNumber = settings?.whatsappNumber || "918482865983";

  return (
    <footer className="bg-charcoal text-gray-300 pt-16 pb-8 border-t-4 border-primary">
      <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
        {/* Column 1: Logo & Tagline */}
        <div className="space-y-4">
          <Link to="/" className="text-2xl font-black font-poppins tracking-wider text-white">
            CHREXAS<span className="text-secondary"> CAFE</span>
          </Link>
          <p className="text-sm text-gray-400 leading-relaxed font-inter">{tagline}</p>
          <div className="flex space-x-4 pt-2">
            <a
              href={igLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full bg-gray-800 hover:bg-primary hover:text-white flex items-center justify-center transition duration-300 text-gray-400"
              aria-label="Instagram"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
              </svg>
            </a>
            <a
              href={fbLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full bg-gray-800 hover:bg-primary hover:text-white flex items-center justify-center transition duration-300 text-gray-400"
              aria-label="Facebook"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z"/>
              </svg>
            </a>
            <a
              href={`https://wa.me/${waNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full bg-gray-800 hover:bg-green-600 hover:text-white flex items-center justify-center transition duration-300 text-gray-400"
              aria-label="WhatsApp"
            >
              <MessageSquare size={18} />
            </a>
          </div>
        </div>

        {/* Column 2: Quick Links */}
        <div>
          <h4 className="text-white font-bold font-poppins text-base mb-4 border-l-4 border-primary pl-2 uppercase tracking-wider">
            Quick Links
          </h4>
          <ul className="space-y-2.5 text-sm font-inter">
            <li>
              <Link to="/menu" className="hover:text-primary hover:underline transition">
                Menu Page
              </Link>
            </li>
            <li>
              <Link to="/offers" className="hover:text-primary hover:underline transition">
                Offers & Coupons
              </Link>
            </li>
            <li>
              <Link to="/profile" className="hover:text-primary hover:underline transition">
                Track Order
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-primary hover:underline transition">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-primary hover:underline transition">
                Contact Us
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 3: Legal */}
        <div>
          <h4 className="text-white font-bold font-poppins text-base mb-4 border-l-4 border-primary pl-2 uppercase tracking-wider">
            Legal Stuff
          </h4>
          <ul className="space-y-2.5 text-sm font-inter">
            <li>
              <span onClick={() => setActiveModal("privacy")} className="hover:text-primary hover:underline cursor-pointer transition">Privacy Policy</span>
            </li>
            <li>
              <span onClick={() => setActiveModal("terms")} className="hover:text-primary hover:underline cursor-pointer transition">Terms & Conditions</span>
            </li>
            <li>
              <span onClick={() => setActiveModal("refund")} className="hover:text-primary hover:underline cursor-pointer transition">Refund Policy</span>
            </li>
            <li>
              <span onClick={() => setActiveModal("disclaimer")} className="hover:text-primary hover:underline cursor-pointer transition">Disclaimer</span>
            </li>
          </ul>
        </div>

        {/* Column 4: Contact Info */}
        <div className="space-y-4 font-inter text-sm">
          <h4 className="text-white font-bold font-poppins text-base mb-4 border-l-4 border-primary pl-2 uppercase tracking-wider">
            Get in Touch
          </h4>
          <div className="flex items-start space-x-3">
            <MapPin size={18} className="text-primary flex-shrink-0 mt-0.5" />
            <span className="text-gray-400">{address}</span>
          </div>
          <div className="flex items-center space-x-3">
            <Phone size={18} className="text-primary flex-shrink-0" />
            <a href={`tel:${phone.replace(/\s+/g, "")}`} className="text-gray-400 hover:text-white transition">
              {phone}
            </a>
          </div>
          <div className="flex items-center space-x-3">
            <Mail size={18} className="text-primary flex-shrink-0" />
            <a href={`mailto:${email}`} className="text-gray-400 hover:text-white transition truncate">
              {email}
            </a>
          </div>
          <a
            href={`tel:${phone.replace(/\s+/g, "")}`}
            className="inline-flex items-center space-x-2 bg-primary hover:bg-primary-dark text-white font-semibold py-2 px-5 rounded-xl transition duration-300 w-full justify-center shadow-lg shadow-primary/20"
          >
            <Phone size={16} />
            <span>Call Us Now</span>
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-8 border-t border-gray-800 text-center md:flex md:justify-between md:items-center text-xs text-gray-500 font-inter">
        <p>Copyright &copy; CHrexas Cafe {currentYear}. All rights reserved.</p>
        <p className="mt-2 md:mt-0">
          Made for CHrexas Cafe &bull; Cash on Delivery Only
        </p>
      </div>

      {/* Legal Modals */}
      {activeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 font-inter">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl relative border border-gray-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={closeModal}
              className="absolute top-4 right-4 text-gray-400 hover:text-charcoal p-1.5 rounded-xl hover:bg-gray-100 transition font-poppins"
              aria-label="Close modal"
            >
              ✕
            </button>
            
            {activeModal === "privacy" && (
              <div className="space-y-4 text-charcoal">
                <h3 className="font-bold font-poppins text-lg text-charcoal border-b pb-2">Privacy Policy</h3>
                <p className="text-xs leading-relaxed text-gray-500">
                  At CHrexas Cafe, we respect your privacy and are committed to protecting your personal data.
                </p>
                <div className="space-y-3 text-xs leading-relaxed text-gray-600">
                  <p>
                    <strong>1. Data Collection:</strong> We collect your Name, Phone Number, and Delivery Address solely to facilitate order preparation, dispatch, and delivery.
                  </p>
                  <p>
                    <strong>2. Data Storage:</strong> Your information is securely stored inside our Firebase database and is never shared, sold, or distributed to third-party marketing companies.
                  </p>
                  <p>
                    <strong>3. WhatsApp Privacy:</strong> When confirming orders or interacting via WhatsApp, your chats are governed by WhatsApp's standard end-to-end encryption and safety policies.
                  </p>
                </div>
              </div>
            )}

            {activeModal === "terms" && (
              <div className="space-y-4 text-charcoal">
                <h3 className="font-bold font-poppins text-lg text-charcoal border-b pb-2">Terms & Conditions</h3>
                <p className="text-xs leading-relaxed text-gray-500">
                  By using this catalog, you agree to comply with and be bound by the following terms of use.
                </p>
                <div className="space-y-3 text-xs leading-relaxed text-gray-600">
                  <p>
                    <strong>1. Catalog Orders Only:</strong> Orders placed on this website represent catalog requests. Preparation and delivery dispatch only begin once confirmed directly with the customer via WhatsApp.
                  </p>
                  <p>
                    <strong>2. Cash on Delivery (COD):</strong> CHrexas Cafe operates on a cash-only basis. Payments must be settled in full with cash (COD) upon physical receipt of delivery or takeaway.
                  </p>
                  <p>
                    <strong>3. Delivery Radius:</strong> Deliveries are strictly limited to the Umbraj locality (pincode 415109). Submissions outside this boundary are subject to immediate cancellation.
                  </p>
                </div>
              </div>
            )}

            {activeModal === "refund" && (
              <div className="space-y-4 text-charcoal">
                <h3 className="font-bold font-poppins text-lg text-charcoal border-b pb-2">Refund & Cancellation Policy</h3>
                <p className="text-xs leading-relaxed text-gray-500">
                  Because CHrexas Cafe operates solely on Cash on Delivery (COD) and WhatsApp communication, our refund and cancellation policies are structured as follows:
                </p>
                <div className="space-y-3 text-xs leading-relaxed text-gray-600">
                  <p>
                    <strong>1. No Online Refunds:</strong> Since no online payments are processed on this catalog website, no digital refunds are issued.
                  </p>
                  <p>
                    <strong>2. Order Cancellations:</strong> You can cancel or edit your order by messaging us on WhatsApp (+91 84828 65983) immediately. Cancellations are free as long as the kitchen has not started preparing your food.
                  </p>
                  <p>
                    <strong>3. Food Issues:</strong> If you receive an incorrect or unsatisfactory item, please send us a photo of the dish on WhatsApp. We will gladly dispatch a replacement or adjust your bill on your next order.
                  </p>
                  <p>
                    <strong>4. Missing or Wrong Items:</strong> If any item is missing from your package or a wrong dish is delivered, notify us on WhatsApp. We will either send a delivery rider with the correct item immediately or deduct its price from your current COD bill.
                  </p>
                  <p>
                    <strong>5. Severe Delays:</strong> If your delivery is delayed by more than 45 minutes beyond the promised timeframe, you reserve the right to cancel the order or refuse receipt at your door without any penalty.
                  </p>
                  <p>
                    <strong>6. Takeaway & Dine-in No-Show:</strong> Pre-ordered takeaway and dine-in items will be held for up to 1.5 hours from your selected time slot. If you do not show up or communicate, the order will be cancelled.
                  </p>
                </div>
              </div>
            )}

            {activeModal === "disclaimer" && (
              <div className="space-y-4 text-charcoal">
                <h3 className="font-bold font-poppins text-lg text-charcoal border-b pb-2">Legal Disclaimer</h3>
                <p className="text-xs leading-relaxed text-gray-500">
                  Please read the following disclaimer regarding the items listed in our menu catalog.
                </p>
                <div className="space-y-3 text-xs leading-relaxed text-gray-600">
                  <p>
                    <strong>1. Product Images:</strong> Food photos and graphics are representative catalog images. Actual dishes, garnishes, and packaging may vary.
                  </p>
                  <p>
                    <strong>2. Allergen Information:</strong> Food is prepared in a common kitchen environment. If you have severe food allergies, please specify them on WhatsApp when confirming your order.
                  </p>
                  <p>
                    <strong>3. Availability:</strong> Menu item availability, pricing, and exact delivery time frames are subject to daily change based on kitchen occupancy and traffic.
                  </p>
                </div>
              </div>
            )}
            
            <button
              onClick={closeModal}
              className="mt-6 w-full bg-primary hover:bg-primary-dark text-white font-bold py-3 rounded-xl transition text-xs shadow-md shadow-primary/10"
            >
              Understand & Close
            </button>
          </div>
        </div>
      )}
    </footer>
  );
};
