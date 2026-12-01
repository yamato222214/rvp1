import React, { useState, useEffect } from 'react';
import { promoSlides } from '../data/catalogSettings';

export default function HeroSlider({ onSelectPromo }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Автопрокрутка слайдера с очисткой эффекта
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % promoSlides.length);
    }, 4500);

    return () => clearInterval(timer);
  }, []);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % promoSlides.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + promoSlides.length) % promoSlides.length);
  };

  return (
    <div className="slider-container">
      <div
        className="slider-wrapper"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {promoSlides.map((slide) => (
          <div
            key={slide.id}
            className="slide-item"
            style={{ background: slide.bg }}
          >
            <span className="slide-tag">{slide.tag}</span>
            <h2 className="slide-title">{slide.title}</h2>
            <p className="slide-desc">{slide.desc}</p>
            <button
              className="btn btn-primary"
              style={{ fontSize: '14px', padding: '10px 22px' }}
              onClick={() => onSelectPromo(slide)}
            >
              {slide.buttonText}
            </button>
          </div>
        ))}
      </div>

      <button className="slider-btn slider-prev" onClick={handlePrev} aria-label="Предыдущий слайд">
        &lt;
      </button>
      <button className="slider-btn slider-next" onClick={handleNext} aria-label="Следующий слайд">
        &gt;
      </button>

      <div className="slider-dots">
        {promoSlides.map((_, idx) => (
          <div
            key={idx}
            className={`dot ${idx === currentIndex ? 'active' : ''}`}
            onClick={() => setCurrentIndex(idx)}
          />
        ))}
      </div>
    </div>
  );
}
