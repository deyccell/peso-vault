/**
 * JS tab navigator with a fully custom bar. Native tabs are intentionally not
 * used: the iOS bar cannot be restyled into a printed surface.
 */
import { Tabs } from 'expo-router/tabs';

import { NeoTabBar } from '@/components/neo/neo-tab-bar';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <NeoTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Vault' }} />
      <Tabs.Screen name="planner" options={{ title: 'Planner' }} />
      <Tabs.Screen name="studio" options={{ title: 'Studio' }} />
    </Tabs>
  );
}
