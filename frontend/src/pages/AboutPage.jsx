import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, GraduationCap, MapPin, ShieldCheck, Terminal, Wrench } from 'lucide-react';
import { useSiteProfile } from '../components/Layout';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { SocialLinksRow } from '../components/SocialIcons';

export function AboutPage() {
  const { data: profile, isLoading } = useSiteProfile();

  if (isLoading) {
    return (
      <div className="editorial-container py-20 text-center font-mono text-xs text-ink-muted">
        // Loading dossier...
      </div>
    );
  }

  const primaryExperience = profile?.experience?.[0];
  const primaryCert = profile?.certifications?.[0];

  const snapshot = [
    {
      label: 'Current Role',
      value: primaryExperience?.role || 'Security Researcher'
    },
    {
      label: 'Organization',
      value: primaryExperience?.organization || 'Independent'
    },
    {
      label: 'Certification',
      value: primaryCert?.name || 'Verified Credentials'
    },
    {
      label: 'Current Build',
      value: profile?.projects?.[0]?.name || 'Security Tooling'
    }
  ];

  return (
    <div className="bg-ivory text-ink">
      {/* Masthead / Editorial Dossier */}
      <section className="editorial-container py-14 md:py-16">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          {/* Portrait Column */}
          <div className="lg:col-span-4">
            <div className="relative border border-ink bg-ivory-deep p-3">
              {/* Viewfinder crop marks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -left-1.5 -top-1.5 h-4 w-4 border-l-2 border-t-2 border-burgundy"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-4 w-4 border-b-2 border-r-2 border-burgundy"
              />
              <div className="aspect-[4/4.8] overflow-hidden bg-ivory">
                <img
                  src={profile?.heroPortraitUrl || '/images/vishnu.png'}
                  alt={profile?.fullName || 'Vishnu Hidesh'}
                  className="h-full w-full object-cover object-top grayscale contrast-[1.16]"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-ivory-line pt-4">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                // Connect
              </span>
              <SocialLinksRow links={profile?.socialLinks} />
            </div>

            <div className="mt-5 border border-ivory-line bg-ivory-soft p-4">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-burgundy">
                // Identity
              </p>
              <dl className="mt-2.5 space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Handle</dt>
                  <dd className="text-ink">@vishnuhidesh</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Domain</dt>
                  <dd className="text-ink">vishnuhidesh.in</dd>
                </div>
                {profile?.location && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">Base</dt>
                    <dd className="inline-flex items-center gap-1 text-right text-ink">
                      <MapPin className="h-3 w-3 text-burgundy" />
                      {profile.location}
                    </dd>
                  </div>
                )}
                {primaryExperience?.organization && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">Affiliation</dt>
                    <dd className="text-right text-ink">{primaryExperience.organization}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {/* Bio Column */}
          <div className="lg:col-span-8">
            <p className="mono-eyebrow text-burgundy">// Dossier · About the Author</p>
            <h1 className="mt-2.5 font-serif text-5xl font-black leading-[1.02] tracking-tight text-ink sm:text-6xl">
              {profile?.fullName || 'Vishnu Hidesh'}
            </h1>
            <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
              {profile?.designation || 'Senior Cybersecurity Researcher · Penetration Tester · Security Operations'}
            </p>

            <div className="mt-6 border-l-[3px] border-burgundy pl-5">
              <p className="font-serif text-xl font-bold leading-snug text-ink sm:text-2xl">
                {profile?.aboutLead}
              </p>
            </div>

            <div className="mt-7">
              <MarkdownRenderer content={profile?.aboutBioMarkdown || ''} />
            </div>

            {profile?.aboutQuote && (
              <blockquote className="mt-8 border border-ink bg-ink px-6 py-5 font-serif text-lg font-bold italic tracking-tight text-ivory-soft sm:text-xl">
                &ldquo;{profile.aboutQuote}&rdquo;
              </blockquote>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/research" className="btn-primary px-6 py-2.5">
                Read Research <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link to="/labs" className="btn-outline px-6 py-2.5">
                Explore Builds
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* At-a-Glance Obsidian Band */}
      <section className="bg-ink text-ivory-soft">
        <div className="editorial-container relative py-7">
          <span
            aria-hidden="true"
            className="hidden h-9 w-[3px] rotate-[22deg] bg-burgundy-bright sm:absolute sm:left-5 sm:top-1/2 sm:block sm:-translate-y-1/2"
          />
          <span
            aria-hidden="true"
            className="hidden h-9 w-[3px] rotate-[22deg] bg-burgundy-bright sm:absolute sm:right-5 sm:top-1/2 sm:block sm:-translate-y-1/2"
          />
          <div className="grid grid-cols-2 gap-y-5 divide-ivory-line/20 lg:grid-cols-4 lg:divide-x">
            {snapshot.map((item) => (
              <div key={item.label} className="px-4 text-center">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-burgundy-bright">
                  {item.label}
                </p>
                <p className="mt-1.5 font-serif text-base font-bold text-ivory-soft sm:text-lg">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Expertise 2x2 Hairline Grid */}
      {profile?.expertiseAreas?.length > 0 && (
        <section className="border-b border-ivory-line py-16">
          <div className="editorial-container">
            <div className="border-b border-ink pb-4">
              <p className="mono-eyebrow text-burgundy">// Capabilities</p>
              <h2 className="mt-1 font-serif text-3xl font-black tracking-tight text-ink sm:text-4xl">
                Areas of Expertise
              </h2>
            </div>
            <div className="mt-8 grid border border-ivory-line bg-ivory-soft md:grid-cols-2">
              {profile.expertiseAreas.map((area, idx) => (
                <div
                  key={`${area.title}-${idx}`}
                  className={`p-7 ${
                    idx % 2 === 0 ? 'md:border-r md:border-ivory-line' : ''
                  } ${idx < 2 ? 'border-b border-ivory-line' : ''} ${
                    idx === 2 ? 'border-b border-ivory-line md:border-b-0' : ''
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-serif text-2xl font-bold text-ink">{area.title}</h3>
                    <span className="font-mono text-sm font-semibold text-burgundy">
                      {area.index || String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <ul className="mt-4 space-y-2 border-t border-ivory-line pt-4 font-sans text-sm text-ink-soft">
                    {area.items.map((entry, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="font-mono text-xs text-burgundy">&gt;</span>
                        <span>{entry}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Experience & Certifications */}
      <section className="border-b border-ivory-line bg-ivory-deep/45 py-16">
        <div className="editorial-container grid gap-12 lg:grid-cols-12">
          {/* Experience */}
          <div className="lg:col-span-7">
            <div className="border-b border-ink pb-4">
              <p className="mono-eyebrow text-burgundy">// Career</p>
              <h2 className="mt-1 font-serif text-3xl font-black text-ink">Experience</h2>
            </div>
            {profile?.experience?.length ? (
              <div className="relative mt-6 space-y-6 border-l border-ivory-line pl-6">
                {profile.experience.map((exp, idx) => (
                  <div key={exp._id || idx} className="relative">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[29px] top-1.5 h-2.5 w-2.5 border ${
                        idx === 0
                          ? 'border-burgundy bg-burgundy'
                          : 'border-ink/40 bg-ivory'
                      }`}
                    />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-serif text-xl font-bold leading-snug text-ink">
                        {exp.role}
                      </h3>
                      {exp.period && (
                        <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                          {exp.period}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-burgundy">
                      {exp.organization}
                      {exp.location ? (
                        <span className="font-normal text-ink-muted"> · {exp.location}</span>
                      ) : null}
                    </p>
                    {exp.description && (
                      <p className="mt-2 font-sans text-sm leading-relaxed text-ink-soft">
                        {exp.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-5 font-mono text-xs text-ink-muted">
                // No experience entries added yet.
              </p>
            )}
          </div>

          {/* Certifications */}
          <div className="lg:col-span-5">
            <div className="border-b border-ink pb-4">
              <p className="mono-eyebrow text-burgundy">// Verified Credentials</p>
              <h2 className="mt-1 font-serif text-3xl font-black text-ink">Certifications</h2>
            </div>
            {profile?.certifications?.length ? (
              <div className="mt-6 space-y-4">
                {profile.certifications.map((cert, idx) => (
                  <div
                    key={cert._id || idx}
                    className={`border p-5 ${
                      idx === 0
                        ? 'border-ink bg-ink text-ivory-soft'
                        : 'border-ivory-line bg-ivory-soft text-ink'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <ShieldCheck
                          className={`mt-0.5 h-5 w-5 shrink-0 ${
                            idx === 0 ? 'text-burgundy-bright' : 'text-burgundy'
                          }`}
                        />
                        <div>
                          <h3 className="font-serif text-lg font-bold leading-snug">{cert.name}</h3>
                          <p
                            className={`mt-1 font-mono text-[11px] uppercase tracking-wider ${
                              idx === 0 ? 'text-ivory-line/80' : 'text-ink-muted'
                            }`}
                          >
                            {cert.issuer}
                            {cert.year ? ` · ${cert.year}` : ''}
                          </p>
                        </div>
                      </div>
                      {cert.credentialUrl && (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className={`inline-flex shrink-0 items-center gap-1 border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                            idx === 0
                              ? 'border-ivory-line/40 text-ivory-soft hover:border-burgundy-bright hover:bg-burgundy'
                              : 'border-ink/30 text-ink hover:bg-ink hover:text-ivory-soft'
                          }`}
                        >
                          Verify <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-5 font-mono text-xs text-ink-muted">
                // No certifications added yet.
              </p>
            )}

            {/* Education */}
            {profile?.education?.length > 0 && (
              <div className="mt-12">
                <div className="border-b border-ink pb-4">
                  <p className="mono-eyebrow text-burgundy">// Academic Background</p>
                  <h2 className="mt-1 font-serif text-3xl font-black text-ink">Education</h2>
                </div>
                <div className="mt-6 space-y-4">
                  {profile.education.map((edu, idx) => (
                    <div
                      key={edu._id || idx}
                      className="border border-ivory-line bg-ivory-soft p-5"
                    >
                      <div className="flex items-start gap-2.5">
                        <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-burgundy" />
                        <div>
                          <h3 className="font-serif text-lg font-bold leading-snug text-ink">
                            {edu.degree}
                          </h3>
                          {edu.field && (
                            <p className="mt-0.5 font-sans text-xs text-ink-soft">{edu.field}</p>
                          )}
                          <p className="mt-1.5 font-mono text-[11px] uppercase tracking-wider text-burgundy">
                            {edu.institution}
                          </p>
                          {edu.period && (
                            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                              {edu.period}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Tooling & Technical Stack Index */}
      {profile?.techStack?.length > 0 && (
        <section className="border-b border-ivory-line py-16">
          <div className="editorial-container">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
              <div>
                <p className="mono-eyebrow text-burgundy">// Environment &amp; Tooling</p>
                <h2 className="mt-1 font-serif text-3xl font-black text-ink">Technical Stack</h2>
              </div>
              <Terminal className="h-5 w-5 text-burgundy" />
            </div>

            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {profile.techStack.map((grp, idx) => (
                <div key={`${grp.group}-${idx}`} className="border-t-2 border-burgundy pt-4">
                  <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
                    {grp.group}
                  </h3>
                  <ul className="mt-4 divide-y divide-ivory-line/80 border-b border-ivory-line/80">
                    {grp.tools.map((tool, i) => (
                      <li key={i} className="py-2 font-mono text-xs text-ink-soft">
                        {tool}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Selected Projects & Initiatives */}
      <section className="border-b border-ivory-line bg-ivory-soft/60 py-16">
        <div className="editorial-container">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
            <div>
              <p className="mono-eyebrow text-burgundy">// Practical Engineering</p>
              <h2 className="mt-1 font-serif text-3xl font-black text-ink">
                Projects &amp; Focus Areas
              </h2>
            </div>
            <a
              href="https://github.com/vishnuhidesh?tab=repositories"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-burgundy hover:text-ink"
            >
              Explore GitHub Repositories <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {profile?.projects?.length ? (
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {profile.projects.map((proj, idx) => (
                <div
                  key={proj._id || idx}
                  className="flex flex-col justify-between border border-ivory-line bg-ivory p-6 transition-colors hover:border-ink"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-burgundy">
                        <Wrench className="h-3.5 w-3.5" />
                        {proj.status || 'Active'}
                      </span>
                      {proj.url && (
                        <a
                          href={proj.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-ink-muted hover:text-burgundy"
                          aria-label={proj.name}
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                    <h3 className="mt-3 font-serif text-2xl font-bold text-ink">{proj.name}</h3>
                    {proj.summary && (
                      <p className="mt-2 font-sans text-sm leading-relaxed text-ink-soft">
                        {proj.summary}
                      </p>
                    )}
                  </div>
                  {proj.tags?.length > 0 && (
                    <div className="mt-5 flex flex-wrap gap-1.5 border-t border-ivory-line pt-4">
                      {proj.tags.map((t) => (
                        <span
                          key={t}
                          className="border border-ivory-line bg-ivory-soft px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-6 font-mono text-xs text-ink-muted">// No projects added yet.</p>
          )}
        </div>
      </section>

      {/* Editorial Connect Strip */}
      <section className="py-14">
        <div className="editorial-container">
          <div className="grid items-center gap-8 border border-ink bg-ink px-7 py-10 text-ivory-soft md:grid-cols-12 md:px-12">
            <div className="md:col-span-8">
              <p className="mono-eyebrow text-burgundy-bright">// Always Learning · Always Building</p>
              <h2 className="mt-2 font-serif text-3xl font-bold leading-tight">
                Interested in security research, tooling, or collaboration?
              </h2>
              <p className="mt-2 max-w-xl font-sans text-sm text-ivory-line/80">
                Follow ongoing research and open-source work on GitHub, or connect professionally on LinkedIn.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 md:col-span-4 md:justify-end">
              <a
                href="https://github.com/vishnuhidesh"
                target="_blank"
                rel="noreferrer noopener"
                className="btn-primary px-5 py-2.5"
              >
                GitHub <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.linkedin.com/in/vishnuhidesh"
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 border border-ivory-line/50 px-5 py-2.5 font-sans text-xs font-semibold tracking-wide text-ivory-soft transition-colors hover:border-white hover:bg-ivory-soft hover:text-ink"
                style={{ borderRadius: '2px' }}
              >
                LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
