import { Redirect, router } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { FloatingNav, type NavItem } from '@/components/navigation/FloatingNav';
import { useBiz } from '@/api/hooks/useBiz';

/** Business nav: Home, Bookings (or Deals for list-only), Scan, Catalog, Menu. */
function BizNav({ state, navigateToTab }: BottomTabBarProps) {
  const { mode: bizMode } = useBiz();
  const listed = bizMode === 'listed';
  const cur = state.routes[state.index];
  const onDeals = cur.name === 'catalog' && (cur.params as { tab?: string } | undefined)?.tab === 'Deals';
  const tab = (name: string) => state.routes.find((r) => r.name === name);
  const to = (name: string) => () => {
    const r = tab(name);
    if (r) navigateToTab(r.key);
  };

  const items: NavItem[] = [
    { key: 'home', label: 'Home', icon: 'home', active: cur.name === 'home', onPress: to('home') },
    listed
      ? { key: 'deals', label: 'Deals', icon: 'tag', active: onDeals, onPress: () => router.navigate({ pathname: '/catalog', params: { tab: 'Deals' } }) }
      : { key: 'bookings', label: 'Bookings', icon: 'calendar', active: cur.name === 'bookings', onPress: to('bookings') },
    { key: 'scan', label: 'Scan', icon: 'qr', active: cur.name === 'scan', onPress: to('scan') },
    { key: 'catalog', label: 'Catalog', icon: 'list', active: cur.name === 'catalog' && !onDeals, onPress: () => router.navigate({ pathname: '/catalog', params: { tab: '' } }) },
    { key: 'menu', label: 'Menu', icon: 'more', active: cur.name === 'menu', onPress: to('menu') },
  ];
  return <FloatingNav items={items} />;
}

/** Business app: dashboard tabs with the same floating glass nav as the customer app. */
export default function BizTabs() {
  const { acting } = useBiz();
  // Signed out, or no business to act for: back to the personal side.
  if (!acting) return <Redirect href="/profile" />;
  return (
    <Tabs tabBar={(p) => <BizNav {...p} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="bookings" />
      <Tabs.Screen name="scan" />
      <Tabs.Screen name="catalog" />
      <Tabs.Screen name="menu" />
    </Tabs>
  );
}
