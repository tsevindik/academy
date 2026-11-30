import React from 'react';

export interface AkademikIkLogoProps {
  /**
   * - 'navbar': Compact cap emblem + wordmark for dark top navigation bar
   * - 'emblem': Full Page-2 style logo with angled "AKADEMİK" & "KAYNAKLARI" along roof slopes and "İNSAN" inside the cap
   * - 'stacked': Page-1 style logo with graduation cap above and "AKADEMİK İNSAN KAYNAKLARI" below
   * - 'mark': Standalone graduation cap icon mark
   */
  variant?: 'navbar' | 'emblem' | 'stacked' | 'mark';
  /**
   * - 'dark': Optimized for dark backgrounds (#1a2b4a Navy, #1565c0 Emerald, #0d47a1 Royal Blue)
   * - 'light': Optimized for light backgrounds (#f5f7fa Cream, White cards, PDF contracts)
   */
  theme?: 'dark' | 'light';
  className?: string;
}

export const AkademikIkLogo: React.FC<AkademikIkLogoProps> = ({
  variant = 'navbar',
  theme = 'dark',
  className = '',
}) => {
  const uniqueId = React.useId().replace(/:/g, '');
  const capGradId = `akd_cap_grad_${uniqueId}`;
  const tasselGradId = `akd_tassel_grad_${uniqueId}`;

  const isDark = theme === 'dark';

  // Site color tokens:
  // Navy: #1a2b4a / #0d47a1
  // Gold: #00acc1 / #E0F2FE / #1565c0
  // Cream: #f5f7fa
  const roofTextFill = isDark ? '#E0F2FE' : '#1a2b4a';
  const innerInsanFill = isDark ? '#1a2b4a' : '#f5f7fa';

  if (variant === 'mark') {
    return (
      <svg
        viewBox="36 44 288 156"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        aria-label="AkademiK İK Kep Logosu"
      >
        <defs>
          <linearGradient
            id={capGradId}
            x1="48"
            y1="52"
            x2="312"
            y2="195"
            gradientUnits="userSpaceOnUse"
          >
            {isDark ? (
              <>
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="55%" stopColor="#00acc1" />
                <stop offset="100%" stopColor="#1565c0" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#1a2b4a" />
                <stop offset="100%" stopColor="#0d47a1" />
              </>
            )}
          </linearGradient>
          <linearGradient
            id={tasselGradId}
            x1="56"
            y1="125"
            x2="87"
            y2="196"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#00acc1" />
          </linearGradient>
        </defs>

        {/* Mortarboard Top Roof with Curved Cutout Arch */}
        <path
          d="M 180 52 L 312 118 L 265 142 L 265 130 Q 180 100 95 130 L 95 142 L 48 118 Z"
          fill={`url(#${capGradId})`}
        />

        {/* Center Text inside Mortarboard: İNSAN */}
        <text
          x="180"
          y="103"
          textAnchor="middle"
          fill={innerInsanFill}
          fontFamily="'DM Sans', sans-serif"
          fontSize="22"
          fontWeight="800"
          letterSpacing="3.5"
        >
          İNSAN
        </text>

        {/* Skullcap Base below Curved Gap */}
        <path
          d="M 105 136 Q 180 108 255 136 L 255 176 L 105 176 Z"
          fill={`url(#${capGradId})`}
        />

        {/* Left Hanging Tassel */}
        <rect
          x="68"
          y="125"
          width="7"
          height="31"
          fill={`url(#${tasselGradId})`}
        />
        <circle cx="71.5" cy="161" r="9.5" fill={`url(#${tasselGradId})`} />
        <path
          d="M 67 168 L 56 190 Q 71.5 198 87 190 L 76 168 Z"
          fill={`url(#${tasselGradId})`}
        />
      </svg>
    );
  }

  if (variant === 'emblem') {
    return (
      <svg
        viewBox="18 24 324 176"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        aria-label="Akademik İnsan Kaynakları Amblem Logosu"
      >
        <defs>
          <linearGradient
            id={capGradId}
            x1="48"
            y1="52"
            x2="312"
            y2="195"
            gradientUnits="userSpaceOnUse"
          >
            {isDark ? (
              <>
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="55%" stopColor="#00acc1" />
                <stop offset="100%" stopColor="#1565c0" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#1a2b4a" />
                <stop offset="100%" stopColor="#0d47a1" />
              </>
            )}
          </linearGradient>
          <linearGradient
            id={tasselGradId}
            x1="56"
            y1="125"
            x2="87"
            y2="196"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#00acc1" />
          </linearGradient>
        </defs>

        {/* Angled Left Roof Text: AKADEMİK (Matches Page 2 of attached PDF) */}
        <text
          x="110"
          y="76"
          transform="rotate(-26.565 110 76)"
          textAnchor="middle"
          fill={roofTextFill}
          fontFamily="'DM Sans', sans-serif"
          fontSize="18.5"
          fontWeight="700"
          letterSpacing="2.2"
        >
          AKADEMİK
        </text>

        {/* Angled Right Roof Text: KAYNAKLARI (Matches Page 2 of attached PDF) */}
        <text
          x="250"
          y="76"
          transform="rotate(26.565 250 76)"
          textAnchor="middle"
          fill={roofTextFill}
          fontFamily="'DM Sans', sans-serif"
          fontSize="18"
          fontWeight="700"
          letterSpacing="1.8"
        >
          KAYNAKLARI
        </text>

        {/* Mortarboard Top Roof with Curved Cutout Arch */}
        <path
          d="M 180 52 L 312 118 L 265 142 L 265 130 Q 180 100 95 130 L 95 142 L 48 118 Z"
          fill={`url(#${capGradId})`}
        />

        {/* Center Text inside Mortarboard: İNSAN */}
        <text
          x="180"
          y="102"
          textAnchor="middle"
          fill={innerInsanFill}
          fontFamily="'DM Sans', sans-serif"
          fontSize="21.5"
          fontWeight="800"
          letterSpacing="3.5"
        >
          İNSAN
        </text>

        {/* Skullcap Base below Curved Gap */}
        <path
          d="M 105 136 Q 180 108 255 136 L 255 176 L 105 176 Z"
          fill={`url(#${capGradId})`}
        />

        {/* Left Hanging Tassel (Gold accent) */}
        <rect
          x="68"
          y="125"
          width="7"
          height="31"
          fill={`url(#${tasselGradId})`}
        />
        <circle cx="71.5" cy="161" r="9.5" fill={`url(#${tasselGradId})`} />
        <path
          d="M 67 168 L 56 190 Q 71.5 198 87 190 L 76 168 Z"
          fill={`url(#${tasselGradId})`}
        />
      </svg>
    );
  }

  if (variant === 'stacked') {
    return (
      <svg
        viewBox="16 42 328 190"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        aria-label="Akademik İnsan Kaynakları Logosu"
      >
        <defs>
          <linearGradient
            id={capGradId}
            x1="48"
            y1="52"
            x2="312"
            y2="195"
            gradientUnits="userSpaceOnUse"
          >
            {isDark ? (
              <>
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="55%" stopColor="#00acc1" />
                <stop offset="100%" stopColor="#1565c0" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#1a2b4a" />
                <stop offset="100%" stopColor="#0d47a1" />
              </>
            )}
          </linearGradient>
          <linearGradient
            id={tasselGradId}
            x1="56"
            y1="125"
            x2="87"
            y2="196"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#00acc1" />
          </linearGradient>
        </defs>

        {/* Mortarboard Top Roof with Curved Cutout Arch (Matches Page 1 of attached PDF) */}
        <path
          d="M 180 52 L 312 118 L 265 142 L 265 130 Q 180 100 95 130 L 95 142 L 48 118 Z"
          fill={`url(#${capGradId})`}
        />

        {/* Skullcap Base below Curved Gap */}
        <path
          d="M 105 136 Q 180 108 255 136 L 255 176 L 105 176 Z"
          fill={`url(#${capGradId})`}
        />

        {/* Left Hanging Tassel */}
        <rect
          x="68"
          y="125"
          width="7"
          height="31"
          fill={`url(#${tasselGradId})`}
        />
        <circle cx="71.5" cy="161" r="9.5" fill={`url(#${tasselGradId})`} />
        <path
          d="M 67 168 L 56 190 Q 71.5 198 87 190 L 76 168 Z"
          fill={`url(#${tasselGradId})`}
        />

        {/* Bottom Subtitle: AKADEMİK İNSAN KAYNAKLARI */}
        <text
          x="180"
          y="220"
          textAnchor="middle"
          fill={roofTextFill}
          fontFamily="'DM Sans', sans-serif"
          fontSize="16.5"
          fontWeight="700"
          letterSpacing="2"
        >
          AKADEMİK İNSAN KAYNAKLARI
        </text>
      </svg>
    );
  }

  // Default: 'navbar' horizontal lockup (Emblem mark + AkademiK İK / AKADEMİK İNSAN KAYNAKLARI)
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <svg
        viewBox="24 28 312 172"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-12 h-8 shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={capGradId}
            x1="48"
            y1="52"
            x2="312"
            y2="195"
            gradientUnits="userSpaceOnUse"
          >
            {isDark ? (
              <>
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="55%" stopColor="#00acc1" />
                <stop offset="100%" stopColor="#1565c0" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#1a2b4a" />
                <stop offset="100%" stopColor="#0d47a1" />
              </>
            )}
          </linearGradient>
          <linearGradient
            id={tasselGradId}
            x1="56"
            y1="125"
            x2="87"
            y2="196"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#00acc1" />
          </linearGradient>
        </defs>

        {/* Angled Left Roof Text: AKADEMİK */}
        <text
          x="110"
          y="76"
          transform="rotate(-26.565 110 76)"
          textAnchor="middle"
          fill={roofTextFill}
          fontFamily="'DM Sans', sans-serif"
          fontSize="18"
          fontWeight="700"
          letterSpacing="2"
        >
          AKADEMİK
        </text>

        {/* Angled Right Roof Text: KAYNAKLARI */}
        <text
          x="250"
          y="76"
          transform="rotate(26.565 250 76)"
          textAnchor="middle"
          fill={roofTextFill}
          fontFamily="'DM Sans', sans-serif"
          fontSize="17.5"
          fontWeight="700"
          letterSpacing="1.6"
        >
          KAYNAKLARI
        </text>

        {/* Mortarboard Top Roof with Curved Cutout Arch */}
        <path
          d="M 180 52 L 312 118 L 265 142 L 265 130 Q 180 100 95 130 L 95 142 L 48 118 Z"
          fill={`url(#${capGradId})`}
        />

        {/* Center Text inside Mortarboard: İNSAN */}
        <text
          x="180"
          y="102"
          textAnchor="middle"
          fill={innerInsanFill}
          fontFamily="'DM Sans', sans-serif"
          fontSize="21.5"
          fontWeight="800"
          letterSpacing="3.5"
        >
          İNSAN
        </text>

        {/* Skullcap Base below Curved Gap */}
        <path
          d="M 105 136 Q 180 108 255 136 L 255 176 L 105 176 Z"
          fill={`url(#${capGradId})`}
        />

        {/* Left Hanging Tassel */}
        <rect
          x="68"
          y="125"
          width="7"
          height="31"
          fill={`url(#${tasselGradId})`}
        />
        <circle cx="71.5" cy="161" r="9.5" fill={`url(#${tasselGradId})`} />
        <path
          d="M 67 168 L 56 190 Q 71.5 198 87 190 L 76 168 Z"
          fill={`url(#${tasselGradId})`}
        />
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={`text-base font-bold tracking-tight font-display ${
            isDark ? 'text-[#E0F2FE]' : 'text-[#1a2b4a]'
          }`}
        >
          AkademiK <span className={isDark ? 'text-white' : 'text-[#00acc1]'}>İK</span>
        </span>
        <span
          className={`text-[9px] font-semibold tracking-[0.14em] uppercase mt-0.5 ${
            isDark ? 'text-slate-300' : 'text-[#475569]'
          }`}
        >
          Akademik İnsan Kaynakları
        </span>
      </span>
    </span>
  );
};
