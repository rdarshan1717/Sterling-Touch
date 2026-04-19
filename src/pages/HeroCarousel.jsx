import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import "./Home.css";
import img1 from "../assets/img/im1.jpg";
import img2 from "../assets/img/im2.jpg";
import img3 from "../assets/img/im3.jpg";

const HeroCarousel = () => {
  const slides = [
    {
      image: img2,

    },
    {
      image: img1,

    },
    {
      image: img3,

    }
  ];

  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [slides.length]);

  return (
    <div className="hero-carousel">
      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          className="slide"
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          style={{ backgroundImage: `url(${slides[current].image})` }}
        >
          <div className="hero-overlay-refined">
            <div className="hero-content-mia">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.8 }}
                className="hero-badge"
              >
                {slides[current].subtitle}
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.8 }}
                className="hero-heading"
              >
                {slides[current].title}
              </motion.h1>

              {/* Hero actions removed as requested */}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="carousel-nav">
        {slides.map((_, index) => (
          <button
            key={index}
            className={`nav-dot ${index === current ? "active" : ""}`}
            onClick={() => setCurrent(index)}
          >
            <span className="dot-inner"></span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default HeroCarousel;
