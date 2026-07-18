import { useState, useEffect } from 'react';

const LoadingScreen = ({ onComplete }) => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
      if (onComplete) onComplete();
    }, 3000);

    return () => clearTimeout(timer);
  }, [onComplete]);

  if (!loading) return null;

  return (
    <div className="loading-screen">
      <div className="loading-spinner">
        <div className="spinner-ring ring-1"></div>
        <div className="spinner-ring ring-2"></div>
        <div className="spinner-ring ring-3"></div>
        <div className="spinner-circle">
          <svg viewBox="0 0 100 100" className="leaf-svg">
            <path
              d="M50 10 C 30 20, 20 40, 25 60 C 30 80, 50 90, 50 90 C 50 90, 70 80, 75 60 C 80 40, 70 20, 50 10 Z"
              fill="currentColor"
              className="leaf"
            />
            <path
              d="M50 20 L50 80"
              stroke="currentColor"
              strokeWidth="2"
              className="leaf-vein"
            />
          </svg>
        </div>
      </div>
      <h1 className="loading-text">AGRINOVA</h1>
      <p className="loading-subtitle">Smart Advisor</p>
    </div>
  );
};

export default LoadingScreen;