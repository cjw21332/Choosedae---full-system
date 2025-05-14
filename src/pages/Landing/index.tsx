import React from 'react';
import Hero from '../../components/home/Hero';
import FeaturedProducts from '../../components/home/FeaturedProducts';
import HowItWorks from '../../components/home/HowItWorks';
import Testimonials from '../../components/home/Testimonials';

const Landing: React.FC = () => {
  return (
    <div>
      <Hero />
      <FeaturedProducts />
      <HowItWorks />
      <Testimonials />
    </div>
  );
};

export default Landing;