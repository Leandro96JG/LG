import type { ProjectArtworkVariant } from '@/data/portfolio';

interface ProjectArtworkProps {
  variant: ProjectArtworkVariant;
  imageUrl?: string;
  title?: string;
  domainLabel?: string;
  className?: string;
}

/**
 * Renders either real production website screenshots in a clean browser frame
 * or a dedicated technical studio illustration (e.g. PulgApp Host PC + Mobile).
 */
export function ProjectArtwork({
  variant,
  imageUrl,
  title,
  domainLabel,
  className = '',
}: ProjectArtworkProps) {
  if (imageUrl) {
    return (
      <div
        className={`relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-paper-pressed border border-diecut flex flex-col ${className}`}
      >
        {/* Minimal browser chrome */}
        <div className="h-6 shrink-0 bg-paper border-b border-diecut px-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-2 h-2 rounded-full bg-orange" />
            <span className="w-2 h-2 rounded-full bg-diecut" />
            <span className="w-2 h-2 rounded-full bg-diecut" />
          </div>
          {domainLabel && (
            <span className="font-mono text-[9px] tracking-wider text-guide truncate max-w-[70%]">
              {domainLabel}
            </span>
          )}
        </div>

        {/* Live capture screenshot */}
        <div className="relative flex-1 overflow-hidden bg-ink/5">
          <img
            src={imageUrl}
            alt={`Captura de ${title ?? variant}`}
            className="w-full h-full object-cover object-top"
            loading="lazy"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-paper-pressed border border-diecut flex items-center justify-center ${className}`}
    >
      {variant === 'pulgapp' && (
        <div className="relative w-full h-full">
          <svg viewBox="0 0 480 300" className="w-full h-full" fill="none">
            <rect width="480" height="300" fill="#ECEAE4" />

            {/* Subtle background blueprint grid */}
            <g stroke="#8C95A2" strokeOpacity="0.18" strokeWidth="1">
              <line x1="0" y1="60" x2="480" y2="60" />
              <line x1="0" y1="150" x2="480" y2="150" />
              <line x1="0" y1="240" x2="480" y2="240" />
              <line x1="120" y1="0" x2="120" y2="300" />
              <line x1="240" y1="0" x2="240" y2="300" />
              <line x1="360" y1="0" x2="360" y2="300" />
            </g>

            {/* Left: Windows Host Server Window (.NET 10 WPF) */}
            <rect x="24" y="42" width="186" height="214" rx="12" fill="#1E252E" />
            <rect x="24" y="42" width="186" height="28" rx="12" fill="#27313D" />
            <circle cx="40" cy="56" r="3.5" fill="#FA5A00" />
            <circle cx="52" cy="56" r="3.5" fill="#505A66" />
            <circle cx="64" cy="56" r="3.5" fill="#505A66" />
            <text x="132" y="59" textAnchor="middle" fill="#8C95A2" fontSize="8.5" fontFamily="monospace">
              HOST PC · .NET 10
            </text>

            {/* Stylized QR code block inside Host */}
            <rect x="40" y="84" width="64" height="64" rx="6" fill="#FFFFFF" />
            <rect x="48" y="92" width="16" height="16" rx="2" fill="#1E252E" />
            <rect x="80" y="92" width="16" height="16" rx="2" fill="#1E252E" />
            <rect x="48" y="124" width="16" height="16" rx="2" fill="#1E252E" />
            <rect x="70" y="112" width="12" height="12" rx="2" fill="#FA5A00" />
            <rect x="86" y="128" width="10" height="10" rx="2" fill="#1E252E" />

            {/* Host Info */}
            <text x="116" y="100" fill="#FFFFFF" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
              WIFI LAN
            </text>
            <text x="116" y="116" fill="#FA5A00" fontSize="9" fontFamily="monospace">
              SCAN QR
            </text>
            <rect x="116" y="128" width="76" height="18" rx="4" fill="#2C3745" />
            <text x="154" y="140" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontFamily="monospace">
              UP TO 8P
            </text>

            {/* 8 Virtual Controller Slots (P1-P4 XBOX + P5-P8 PS4) */}
            <text x="40" y="172" fill="#8C95A2" fontSize="8" fontFamily="monospace">
              SLOTS XBOX 360 + PS4
            </text>
            {[0, 1, 2, 3].map((idx) => (
              <g key={`top-${idx}`}>
                <rect
                  x={40 + idx * 39}
                  y="182"
                  width="33"
                  height="26"
                  rx="5"
                  fill={idx < 2 ? '#FA5A00' : '#2C3745'}
                />
                <text
                  x={56.5 + idx * 39}
                  y="199"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="8.5"
                  fontFamily="monospace"
                >
                  P{idx + 1}
                </text>
              </g>
            ))}
            {[4, 5, 6, 7].map((idx) => (
              <g key={`bot-${idx}`}>
                <rect
                  x={40 + (idx - 4) * 39}
                  y="214"
                  width="33"
                  height="26"
                  rx="5"
                  fill="#2C3745"
                  stroke="#3E4B5B"
                />
                <text
                  x={56.5 + (idx - 4) * 39}
                  y="231"
                  textAnchor="middle"
                  fill="#CBD2DA"
                  fontSize="8.5"
                  fontFamily="monospace"
                >
                  P{idx + 1}
                </text>
              </g>
            ))}

            {/* Center: Wi-Fi Signal Waves & Connection Bridge */}
            <path
              d="M 216 150 H 276"
              stroke="#FA5A00"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <path d="M 232 126 C 242 118 250 118 260 126" stroke="#FA5A00" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M 226 116 C 240 105 252 105 266 116" stroke="#1E252E" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />

            {/* Right: Landscape Android Phone Gamepad (Flutter Client) */}
            <rect
              x="280"
              y="76"
              width="176"
              height="148"
              rx="22"
              fill="#FFFFFF"
              stroke="#1E252E"
              strokeWidth="2.4"
            />
            <rect x="292" y="88" width="152" height="124" rx="14" fill="#F7F7F5" stroke="#D8DCE2" />

            {/* Shoulder triggers */}
            <rect x="304" y="96" width="38" height="12" rx="4" fill="#1E252E" />
            <rect x="394" y="96" width="38" height="12" rx="4" fill="#FA5A00" />
            <text x="323" y="105" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontFamily="monospace">LB</text>
            <text x="413" y="105" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontFamily="monospace">RB</text>

            {/* Left D-Pad + Stick */}
            <circle cx="332" cy="150" r="22" fill="#ECEAE4" stroke="#D8DCE2" />
            <rect x="328" y="136" width="8" height="28" rx="2" fill="#1E252E" />
            <rect x="318" y="146" width="28" height="8" rx="2" fill="#1E252E" />
            <circle cx="348" cy="186" r="11" fill="#1E252E" />
            <circle cx="348" cy="186" r="5" fill="#FA5A00" />

            {/* Right ABXY Buttons */}
            <circle cx="408" cy="134" r="7.5" fill="#1E252E" />
            <circle cx="424" cy="150" r="7.5" fill="#FA5A00" />
            <circle cx="408" cy="166" r="7.5" fill="#1E252E" />
            <circle cx="392" cy="150" r="7.5" fill="#1E252E" />
            <circle cx="390" cy="186" r="11" fill="#1E252E" />

            <text x="368" y="246" textAnchor="middle" fill="#1E252E" fontSize="9.5" fontFamily="monospace">
              ANDROID GAMEPAD CLIENT
            </text>
          </svg>

          {/* Official PulgApp Icon badge centered on bridge */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-xl bg-vinyl border border-diecut shadow-sticker p-1 flex items-center justify-center">
            <img
              src="/projects/pulgapp-icon.png"
              alt="Ícono PulgApp"
              className="w-full h-full object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}
