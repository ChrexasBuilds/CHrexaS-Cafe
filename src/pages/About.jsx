import React from "react";
import { Link } from "react-router-dom";
import { Sparkles, Utensils, Heart, Shield } from "lucide-react";

export default function About() {
  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 font-inter space-y-16">
      {/* Hero Intro */}
      <section className="text-center max-w-2xl mx-auto space-y-4">
        <span className="text-primary font-bold text-xs uppercase tracking-widest font-poppins">Our story</span>
        <h1 className="text-3xl md:text-5xl font-black font-poppins text-charcoal leading-tight">
          CHrexas Cafe
        </h1>
        <div className="w-16 h-1 bg-primary mx-auto rounded-full" />
        <p className="text-sm md:text-base text-gray-500 leading-relaxed pt-2">
          Established in 2024, CHrexas Cafe was founded on a simple philosophy: serving premium, fresh, and delicious food to our local neighborhood with lightning-fast delivery and a cozy dine-in experience.
        </p>
      </section>

      {/* Grid of Values */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition text-center space-y-3">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mx-auto">
            <Utensils size={24} />
          </div>
          <h3 className="font-bold font-poppins text-charcoal text-base">Fresh Ingredients</h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            All our veggies, dairy, and breads are sourced from local farms and bakeries daily to ensure unmatched freshness.
          </p>
        </div>
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition text-center space-y-3">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mx-auto">
            <Heart size={24} />
          </div>
          <h3 className="font-bold font-poppins text-charcoal text-base">Prepared with Love</h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            Our expert chefs treat every meal as a work of art. Taste the handcrafted passion in every bite of pizza, burger, or pasta.
          </p>
        </div>
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition text-center space-y-3">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mx-auto">
            <Sparkles size={24} />
          </div>
          <h3 className="font-bold font-poppins text-charcoal text-base">Local Neighborhood Favourite</h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            We are proud to serve as the community's go-to meeting place and kitchen. Connecting friends over delicious food.
          </p>
        </div>
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-md transition text-center space-y-3">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mx-auto">
            <Shield size={24} />
          </div>
          <h3 className="font-bold font-poppins text-charcoal text-base">100% COD Security</h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            With Cash on Delivery only, you never have to worry about card leaks, failed bank servers, or payment gateways. Safe & simple.
          </p>
        </div>
      </section>

      {/* Philosophy Banner section */}
      <section className="bg-charcoal rounded-[40px] p-8 md:p-16 flex flex-col md:flex-row items-center justify-between text-white shadow-xl gap-8">
        <div className="space-y-4 md:max-w-xl">
          <h2 className="text-2xl md:text-4xl font-black font-poppins leading-tight">
            Handcrafted Meals, Sourced Locally & Served Instantly
          </h2>
          <p className="text-sm text-gray-400 leading-relaxed">
            From our hot wood-fired pizzas to our freshly grilled artisanal burgers, we bring the best tastes to your doorstep or table. We prioritize the health and trust of our clients above everything.
          </p>
          <div className="pt-2">
            <Link
              to="/menu"
              className="inline-flex items-center space-x-2 bg-primary hover:bg-primary-dark text-white font-bold py-3 px-6 rounded-xl transition shadow shadow-primary/10"
            >
              <span>Explore Our Menu</span>
            </Link>
          </div>
        </div>
        <div className="w-full md:w-1/3 rounded-3xl overflow-hidden shadow-2xl h-[250px] md:h-auto">
          <img
            src="https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?q=80&w=600"
            alt="Cafe Chef Preparing Food"
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
      </section>
    </div>
  );
}
