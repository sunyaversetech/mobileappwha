import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { FloatingNav } from '@/components/navigation/FloatingNav';
import type { IconName } from '@/theme';

const TABS: Record<string, { label: string; icon: IconName }> = {
  explore: { label: 'Explore', icon: 'compass' },
  activity: { label: 'Activity', icon: 'calendarCheck' },
  profile: { label: 'Profile', icon: 'user' },
};

function CustomerNav({ state, navigateToTab }: BottomTabBarProps) {
  return (
    <FloatingNav
      items={state.routes.map((r, i) => ({
        key: r.key,
        label: TABS[r.name]?.label ?? r.name,
        icon: TABS[r.name]?.icon ?? 'compass',
        active: i === state.index,
        onPress: () => navigateToTab(r.key),
      }))}
    />
  );
}

/** Customer app: Explore / Activity / Profile with the floating glass nav. */
export default function CustomerTabs() {
  return (
    <Tabs tabBar={(p) => <CustomerNav {...p} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="activity" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
