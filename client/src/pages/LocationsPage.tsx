import { useState } from 'react';
import { useBranches } from '@/hooks/useBranches';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { LocationsHero } from '@/components/locations/LocationsHero';
import { ShopMap } from '@/components/locations/ShopMap';
import { ShopList } from '@/components/locations/ShopList';
import { HoursSection } from '@/components/locations/HoursSection';
import { CounterNotes } from '@/components/locations/CounterNotes';
import { DEMO_BRANCHES } from '@/components/locations/locationsData';

export default function LocationsPage() {
  const { data: apiBranches = [] } = useBranches();
  const branches = apiBranches.length > 0 ? apiBranches : DEMO_BRANCHES;
  const [active, setActive] = useState(0);
  const current = Math.min(active, branches.length - 1);

  return (
    <PageTransition>
      <SEO
        title="Locations"
        description="Three London shops: Marylebone, Shoreditch and Notting Hill. Opening hours, addresses and directions."
        path="/locations"
        image="/images/locations/loc-marylebone.webp"
      />

      <div className="loc-page">
        <LocationsHero branches={branches} />

        <div className="loc-shops">
          <ShopMap branches={branches} active={current} onSelect={setActive} />
          <ShopList branches={branches} active={current} onSelect={setActive} />
        </div>

        <HoursSection branches={branches} />
        <CounterNotes />
      </div>
    </PageTransition>
  );
}
