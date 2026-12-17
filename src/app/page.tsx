import Chrome from '@/components/Chrome';
import IntroReveal from '@/components/IntroReveal';
import Landing from '@/components/Landing';
import Providers from '@/components/Providers';

// Fully static: rendered once at build time and served from the CDN.
export const dynamic = 'force-static';

export default function Page() {
  return (
    <Providers>
      <IntroReveal />
      <Chrome />
      <Landing />
    </Providers>
  );
}
