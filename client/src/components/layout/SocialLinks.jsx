import React from 'react';

function InstagramIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TikTokIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.13v13.38a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9a6.03 6.03 0 0 0-.79-.05A6.01 6.01 0 0 0 3.8 14.96a6.01 6.01 0 0 0 6.01 6.04 6.01 6.01 0 0 0 6.01-6.01V8.71a7.93 7.93 0 0 0 4.65 1.5V7.09c-.3 0-.59-.14-.88-.4Z" />
    </svg>
  );
}

function FacebookIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 21v-7.5h2.52l.38-2.93H13.5V8.7c0-.85.24-1.43 1.45-1.43h1.55V4.65c-.27-.04-1.19-.12-2.26-.12-2.24 0-3.77 1.37-3.77 3.88v2.16H8v2.93h2.47V21h3.03Z" />
    </svg>
  );
}

function YouTubeIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46A2.75 2.75 0 0 0 2.42 7.2 28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95c.28-1.59.42-3.2.42-4.81s-.14-3.22-.42-4.81ZM10 15.15V8.85L15.45 12 10 15.15Z" />
    </svg>
  );
}

function TripAdvisorIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="7.5" cy="14" r="3.5" />
      <circle cx="16.5" cy="14" r="3.5" />
      <circle cx="7.5" cy="14" r="1" fill="currentColor" />
      <circle cx="16.5" cy="14" r="1" fill="currentColor" />
      <path d="M10.8 14h2.4l-1.2 2.2-1.2-2.2Z" />
      <path d="M3 10.5C5.2 8.3 8.4 7 12 7s6.8 1.3 9 3.5" />
    </svg>
  );
}

export function getActiveSocialNetworks(settings = {}) {
  const candidates = [
    { key: 'instagram_url', label: 'Instagram', url: settings.instagram_url, Icon: InstagramIcon },
    { key: 'tiktok_url', label: 'TikTok', url: settings.tiktok_url, Icon: TikTokIcon },
    { key: 'facebook_url', label: 'Facebook', url: settings.facebook_url, Icon: FacebookIcon },
    { key: 'youtube_url', label: 'YouTube', url: settings.youtube_url, Icon: YouTubeIcon },
    { key: 'tripadvisor_url', label: 'TripAdvisor', url: settings.tripadvisor_url, Icon: TripAdvisorIcon },
  ];

  return candidates.filter((item) => {
    const u = String(item.url || '').trim();
    if (!u) return false;
    // Ignore bare homepage placeholders without profile path
    if (/^https?:\/\/(www\.)?(instagram|facebook|tiktok|youtube|tripadvisor)\.com\/?$/i.test(u)) {
      return false;
    }
    return true;
  });
}

export default function SocialLinks({ settings, variant = 'dark', showLabels = false }) {
  const active = getActiveSocialNetworks(settings);
  if (active.length === 0) return null;

  const buttonStyle =
    variant === 'light'
      ? 'border-sage-200 bg-white text-sage-800 hover:border-sage-600 hover:bg-sage-600 hover:text-white shadow-soft'
      : 'border-white/20 bg-white/5 text-cream-100 hover:border-gold-400 hover:bg-gold-500/20 hover:text-gold-400';

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {active.map(({ key, label, url, Icon }) => (
        <a
          key={key}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className={`inline-flex items-center justify-center gap-2 rounded-full border transition-all duration-300 ${
            showLabels ? 'px-3.5 py-2 text-xs font-medium' : 'h-10 w-10'
          } ${buttonStyle}`}
        >
          <Icon className="h-4 w-4 shrink-0" />
          {showLabels && <span>{label}</span>}
        </a>
      ))}
    </div>
  );
}
