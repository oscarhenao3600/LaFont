import React, { useState, useEffect } from 'react';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import WhatsAppFloat from '../components/layout/WhatsAppFloat.jsx';
import HeroSection from '../components/home/HeroSection.jsx';
import PhilosophySection from '../components/home/PhilosophySection.jsx';
import CabinsSection from '../components/home/CabinsSection.jsx';
import GastronomySection from '../components/home/GastronomySection.jsx';
import ExperiencesSection from '../components/home/ExperiencesSection.jsx';
import GallerySection from '../components/home/GallerySection.jsx';
import ReviewsSection from '../components/home/ReviewsSection.jsx';
import LocationSection from '../components/home/LocationSection.jsx';
import BookingModal from '../components/booking/BookingModal.jsx';
import { useSite } from '../context/SiteContext.jsx';
import { api } from '../services/api.js';

export default function HomePage() {
  const { cabins, loading } = useSite();
  const [displayedCabins, setDisplayedCabins] = useState([]);
  const [activeSearch, setActiveSearch] = useState(null);
  const [bookingCabin, setBookingCabin] = useState(null);
  const [preselectedExperiences, setPreselectedExperiences] = useState([]);

  useEffect(() => {
    if (!activeSearch) {
      setDisplayedCabins(cabins);
    }
  }, [cabins, activeSearch]);

  const handleSearchAvailability = async ({ checkIn, checkOut, guests }) => {
    setActiveSearch({ checkIn, checkOut, guests });
    try {
      const data = await api.getCabins({ check_in: checkIn, check_out: checkOut, guests });
      setDisplayedCabins(data.cabins || []);
    } catch {
      setDisplayedCabins(cabins);
    }
  };

  const handleClearSearch = () => {
    setActiveSearch(null);
    setDisplayedCabins(cabins);
  };

  const handleBookWithExperience = (experienceId) => {
    setPreselectedExperiences([experienceId]);
    if (cabins.length > 0) {
      setBookingCabin(cabins[0]);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream-50">
        <img
          src="/images/brand/logo-sage.png"
          alt="La Font Ecolodge"
          className="h-24 w-auto animate-pulse object-contain"
        />
        <p className="mt-4 text-xs uppercase tracking-[0.28em] text-sage-600">
          La Font Ecolodge · Buenavista, Quindío
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-50 text-ink">
      <Navbar
        onQuickBook={() => {
          document.querySelector('#cabanas')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <main>
        <HeroSection
          activeSearch={activeSearch}
          onSearchAvailability={handleSearchAvailability}
          onClearSearch={handleClearSearch}
        />

        <PhilosophySection />

        <CabinsSection
          cabinsList={displayedCabins}
          activeSearch={activeSearch}
          onClearSearch={handleClearSearch}
          onSelectCabinToBook={(cabin) => {
            setPreselectedExperiences([]);
            setBookingCabin(cabin);
          }}
        />

        <GastronomySection />

        <ExperiencesSection onBookWithExperience={handleBookWithExperience} />

        <GallerySection />

        <ReviewsSection />

        <LocationSection />
      </main>

      <Footer />
      <WhatsAppFloat />

      {bookingCabin && (
        <BookingModal
          cabin={bookingCabin}
          initialCheckIn={activeSearch?.checkIn || ''}
          initialCheckOut={activeSearch?.checkOut || ''}
          initialGuests={activeSearch?.guests || 2}
          initialExperienceIds={preselectedExperiences}
          onClose={() => {
            setBookingCabin(null);
            setPreselectedExperiences([]);
          }}
        />
      )}
    </div>
  );
}
