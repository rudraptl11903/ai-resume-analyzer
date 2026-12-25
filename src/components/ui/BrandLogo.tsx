import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Left brain hemisphere */}
    <path
      d="M23 11.5C23 8.46 20.54 6 17.5 6C15.14 6 13.13 7.49 12.36 9.58C9.92 10.17 8.1 12.36 8.1 14.98C8.1 16.03 8.39 17.01 8.89 17.85C6.88 18.88 5.5 20.97 5.5 23.38C5.5 26.25 7.46 28.66 10.12 29.36C10.04 29.78 10 30.22 10 30.67C10 33.9 12.22 36.61 15.22 37.36C15.72 39.73 17.82 41.5 20.33 41.5C21.81 41.5 23 40.31 23 38.83V11.5Z"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14.5 16.5C16.2 16.5 17.5 17.8 17.5 19.5C17.5 21.2 16.2 22.5 14.5 22.5M12.5 28C14.5 27.6 16.5 28.7 17.2 30.6M22.5 24H18.5M17.5 12.5C18.8 13 19.5 14.2 19.5 15.5"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Right brain hemisphere */}
    <path
      d="M25 11.5C25 8.46 27.46 6 30.5 6C32.86 6 34.87 7.49 35.64 9.58C38.08 10.17 39.9 12.36 39.9 14.98C39.9 16.03 39.61 17.01 39.11 17.85C41.12 18.88 42.5 20.97 42.5 23.38C42.5 26.25 40.54 28.66 37.88 29.36C37.96 29.78 38 30.22 38 30.67C38 33.9 35.78 36.61 32.78 37.36C32.28 39.73 30.18 41.5 27.67 41.5C26.19 41.5 25 40.31 25 38.83V11.5Z"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M33.5 16.5C31.8 16.5 30.5 17.8 30.5 19.5C30.5 21.2 31.8 22.5 33.5 22.5M35.5 28C33.5 27.6 31.5 28.7 30.8 30.6M25.5 24H29.5M30.5 12.5C29.2 13 28.5 14.2 28.5 15.5"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
