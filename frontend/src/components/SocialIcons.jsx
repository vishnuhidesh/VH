import { Github, Linkedin, Youtube, Mail, Globe } from 'lucide-react';

function XLogo({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function SocialIcon({ platform, className = 'h-[18px] w-[18px]' }) {
  switch (String(platform || '').toLowerCase()) {
    case 'github':
      return <Github className={className} />;
    case 'linkedin':
      return <Linkedin className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    case 'x':
    case 'twitter':
      return <XLogo className={className} />;
    case 'email':
    case 'mail':
      return <Mail className={className} />;
    default:
      return <Globe className={className} />;
  }
}

export function SocialLinksRow({ links = [], className = '' }) {
  if (!links?.length) return null;
  return (
    <div className={`flex flex-wrap items-center gap-4 ${className}`}>
      {links.map((item, idx) => (
        <a
          key={`${item.platform}-${idx}`}
          href={item.url}
          target={item.url.startsWith('mailto:') ? undefined : '_blank'}
          rel={item.url.startsWith('mailto:') ? undefined : 'noreferrer noopener'}
          aria-label={item.label || item.platform}
          title={item.label || item.platform}
          className="text-ink transition-colors hover:text-burgundy"
        >
          <SocialIcon platform={item.platform} />
        </a>
      ))}
    </div>
  );
}
