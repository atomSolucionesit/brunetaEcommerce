import { FeaturedRail } from '@/components/home/FeaturedRail';
import { HeroScene } from '@/components/home/HeroScene';
import { InteriorsSection } from '@/components/home/InteriorsSection';
import { RoomsSection } from '@/components/home/RoomsSection';
import { VisitSection } from '@/components/home/VisitSection';
import { ShopSection } from '@/components/shop/ShopSection';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function HomePage() {
  useDocumentTitle();
  return (
    <>
      <HeroScene />
      <RoomsSection />
      <FeaturedRail />
      <ShopSection />
      <InteriorsSection />
      <VisitSection />
    </>
  );
}
