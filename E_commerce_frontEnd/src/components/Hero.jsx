import { useState, useEffect } from "react";
import "../css/Hero.css";

const HERO_SLIDES = [
  {
    src: "/product1.jpg",
    alt: "Aether Studio Headphones",
    caption: "Aether Studio Headphones",
    tag: "Audio Collection",
  },
  {
    src: "/product2.jpg",
    alt: "Chronos Minimalist Watch",
    caption: "Chronos Minimalist Watch",
    tag: "Wearables",
  },
  {
    src: "/product3.jpg",
    alt: "Monolith Ceramic Pour-Over",
    caption: "Monolith Ceramic Pour-Over",
    tag: "Living Essentials",
  },
  {
    src: "/product4.jpg",
    alt: "Solis Ambient Desk Lamp",
    caption: "Solis Ambient Desk Lamp",
    tag: "Workspace",
  },
  {
    src: "/product5.jpg",
    alt: "Nomad Leather Weekender",
    caption: "Nomad Leather Weekender",
    tag: "Travel & Carry",
  },
  {
    src: "/product6.jpg",
    alt: "Sora Mechanical Keyboard",
    caption: "Sora Mechanical Keyboard",
    tag: "Workspace",
  },
];

function Hero() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [isPaused]);

  const goPrev = () => {
    setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const goNext = () => {
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <section className="hero-section animate-slide-up">
      <div className="hero-content">
        <span className="hero-tag">NEW COLLECTION</span>
        <h1 className="hero-title">
          Simplicity in Form.<br />
          Excellence in Function.
        </h1>
        <p className="hero-subtitle">
          A refined collection of daily essentials crafted with premium materials and conscious design. Made to elevate the ritual of your everyday life.
        </p>
        <div className="hero-actions">
          <a href="#collection" className="btn-primary">
            Shop Collection <i className="fa-solid fa-arrow-right"></i>
          </a>
        </div>
      </div>

      <div
        className="hero-image-wrapper"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div
          className="hero-slider-track"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {HERO_SLIDES.map((slide, idx) => (
            <div key={idx} className="hero-slide">
              <img
                src={slide.src}
                alt={slide.alt}
                className="hero-img"
                onError={(e) => {
                  e.target.src =
                    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80";
                }}
              />
              <div className="hero-slide-caption">
                <span className="hero-slide-tag">{slide.tag}</span>
                <strong className="hero-slide-title">{slide.caption}</strong>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="hero-slider-btn hero-slider-prev"
          onClick={goPrev}
          aria-label="Previous slide"
        >
          <i className="fa-solid fa-chevron-left"></i>
        </button>

        <button
          type="button"
          className="hero-slider-btn hero-slider-next"
          onClick={goNext}
          aria-label="Next slide"
        >
          <i className="fa-solid fa-chevron-right"></i>
        </button>

        <div className="hero-slider-dots">
          {HERO_SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`hero-slider-dot ${idx === currentSlide ? "active" : ""}`}
              onClick={() => setCurrentSlide(idx)}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default Hero;
