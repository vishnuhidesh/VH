import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from '../App';

describe('VH. Platform Frontend', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn(async (url) => {
      const str = String(url);
      if (str.includes('/auth/me')) {
        return { ok: false, status: 401, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ error: 'Unauthorized' }) };
      }
      if (str.includes('/stats')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ notes: 42, labs: 12, learningPaths: 4, learners: 120 })
        };
      }
      if (str.includes('/profile')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            profile: {
              brandMark: 'VH.',
              fullName: 'Vishnu Hidesh',
              designation: 'Cybersecurity Researcher · Trainer · Educator',
              heroEyebrow: 'CYBERSECURITY / RESEARCH / EDUCATION',
              heroHeadlineLines: ['Break.', 'Analyze.', 'Understand.', 'Secure.'],
              socialLinks: []
            }
          })
        };
      }
      return {
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ items: [] })
      };
    });
  });

  it('renders the editorial hero identity and primary CTAs', async () => {
    render(<App />);
    expect(await screen.findByText('Break.')).toBeInTheDocument();
    expect(screen.getByText('Secure.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explore Labs/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Read My Research/i })).toBeInTheDocument();
  });

  it('displays backend-fetched statistics in the strip', async () => {
    render(<App />);
    expect(await screen.findByText('42')).toBeInTheDocument();
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.getAllByText('Technical Notes').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Hands-on Labs').length).toBeGreaterThanOrEqual(1);
  });
});
