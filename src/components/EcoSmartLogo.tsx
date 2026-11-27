import React from 'react';

interface EcoSmartLogoProps {
  primaryColor?: string;
  accentColor?: string;
  styleVariant?: 'leaf-recycle' | 'sprout-circle' | 'shield-leaf';
  size?: number;
}

export const EcoSmartLogo: React.FC<EcoSmartLogoProps> = ({
  primaryColor = '#14532d',
  accentColor = '#22c55e',
  styleVariant = 'leaf-recycle',
  size = 36,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="10" fill={primaryColor} />
      {styleVariant === 'leaf-recycle' && (
        <>
          {/* Circular recycling arc */}
          <path
            d="M20 8.5C13.65 8.5 8.5 13.65 8.5 20C8.5 22.95 9.61 25.64 11.44 27.68"
            stroke="#dcfce7"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M20 31.5C26.35 31.5 31.5 26.35 31.5 20C31.5 17.05 30.39 14.36 28.56 12.32"
            stroke={accentColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Arrowheads */}
          <path
            d="M18.2 6.5L21 8.5L18.2 10.6"
            stroke="#dcfce7"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21.8 33.5L19 31.5L21.8 29.4"
            stroke={accentColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Center Leaf */}
          <path
            d="M25.5 14.5C20.2 14.5 15.5 17.8 15.5 23.2C15.5 24.4 15.8 25.4 16.3 26.2C18.9 25.7 24.8 23.4 25.5 14.5Z"
            fill="#ffffff"
          />
          <path
            d="M15 26.5C17.8 23.6 20.8 20.5 24 17.5"
            stroke={primaryColor}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}
      {styleVariant === 'sprout-circle' && (
        <>
          <circle cx="20" cy="20" r="11.5" stroke="#dcfce7" strokeWidth="2" strokeDasharray="5 3" />
          <path
            d="M20 28V18M20 18C20 14.5 23 12 27 12C27 15.5 24.5 18 20 18ZM20 21C20 17.8 17.2 15.5 13 15.5C13 18.8 15.8 21 20 21Z"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {styleVariant === 'shield-leaf' && (
        <>
          <path
            d="M20 8L29.5 12V19.5C29.5 25.3 25.4 30.3 20 32C14.6 30.3 10.5 25.3 10.5 19.5V12L20 8Z"
            stroke="#dcfce7"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M24 15.5C20 15.5 16.5 18 16.5 22.5C18.8 22.2 23.2 20.5 24 15.5Z"
            fill="#ffffff"
          />
        </>
      )}
    </svg>
  );
};
