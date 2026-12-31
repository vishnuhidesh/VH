import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

export function useSiteProfile() {
  return useQuery({
    queryKey: ['site-profile'],
    queryFn: async () => {
      const data = await api.get('/profile');
      return data.profile;
    },
    staleTime: 5 * 60 * 1000
  });
}

export function Layout({ children, hideNavbar = false }) {
  const { data: profile } = useSiteProfile();

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-ink">
      {!hideNavbar && <Navbar profile={profile} />}
      <main className="flex-1">{children}</main>
      <Footer profile={profile} />
    </div>
  );
}
