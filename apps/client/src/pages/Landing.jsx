import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Hero from '@/components/landing/Hero';
import About from '@/components/landing/About';
import MapSection from '@/components/landing/MapSection';
import Stats from '@/components/landing/Stats';
import Gallery from '@/components/landing/Gallery';
import Reviews from '@/components/landing/Reviews';

export default function Landing() {
  const { hash } = useLocation();

  // Arriving from another page as /#gallery: the router restores scroll to the
  // top, so the anchor has to be applied once this page has mounted.
  useEffect(() => {
    if (!hash) return;
    const target = document.querySelector(hash);
    if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'smooth' }));
  }, [hash]);

  return (
    <>
      <Hero />
      <About />
      <MapSection />
      <Stats />
      <Gallery />
      <Reviews />
    </>
  );
}
