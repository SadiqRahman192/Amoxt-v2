import React from 'react';

interface DiscountBadgeProps {
  discountRate: number;
  className?: string;
}

const DiscountBadge: React.FC<DiscountBadgeProps> = ({ discountRate, className }) => (
  <span className={className}>
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="badge-burst-yellow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fffbe6" stopOpacity="0.95" />
          <stop offset="70%" stopColor="#fde68a" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="1" />
        </radialGradient>
        <linearGradient id="badge-border-orange" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f59e42" />
          <stop offset="1" stopColor="#fbbf24" />
        </linearGradient>
        <filter id="badge-shadow" x="-8" y="-8" width="96" height="96" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="4" stdDeviation="8" floodColor="#fbbf24" floodOpacity="0.25" />
        </filter>
      </defs>
      {/* Starburst shape with border */}
      <g filter="url(#badge-shadow)">
        <polygon points="40,8 47,26 66,18 56,36 74,40 56,44 66,62 47,54 40,72 33,54 14,62 24,44 6,40 24,36 14,18 33,26" fill="url(#badge-burst-yellow)" stroke="url(#badge-border-orange)" strokeWidth="4" />
      </g>
      {/* Centered discount text with padding */}
      <text x="40" y="40" textAnchor="middle" fontSize="26" fontWeight="bold" fill="#fff" dy="-2" style={{ fontFamily: 'Inter, Segoe UI, Arial, sans-serif', letterSpacing: '1px', textShadow: '0 2px 8px #fbbf2499' }}>
        {discountRate}%
      </text>
      <text x="40" y="56" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#fff" style={{ fontFamily: 'Inter, Segoe UI, Arial, sans-serif', letterSpacing: '1px', textShadow: '0 2px 8px #fbbf2499' }}>
        OFF
      </text>
    </svg>
  </span>
);

export default DiscountBadge; 