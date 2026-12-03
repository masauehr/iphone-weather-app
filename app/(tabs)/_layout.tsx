import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { KikikuruTabIcon } from '@/components/ui/KikikuruTabIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  /* PCなど幅の広いweb表示ではタブを上部に置く */
  const { width } = useWindowDimensions();
  const isWideWeb = Platform.OS === 'web' && width >= 768;
  /* webは低いタブバーに合わせてアイコンを小さくする */
  const iconSize = Platform.OS === 'web' ? 18 : 24;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        /* SDK58でpressColorの型(null許容)が食い違うためキャストで回避 */
        tabBarButton: HapticTab as any,
        /* webは高さを抑えつつ、アイコンとラベルが切れないよう余白と寸法を指定 */
        tabBarPosition: isWideWeb ? 'top' : 'bottom',
        tabBarStyle: Platform.OS === 'web'
          ? { height: 40, paddingBottom: 0 }
          : undefined,
        tabBarIconStyle: Platform.OS === 'web' ? { height: 18 } : undefined,
        tabBarLabelStyle: Platform.OS === 'web' ? { fontSize: 10, lineHeight: 12 } : undefined,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: '天気予報',
          tabBarIcon: ({ color }) => <IconSymbol size={iconSize} name="cloud.sun.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="radar"
        options={{
          title: '衛星/レーダー',
          tabBarIcon: ({ color }) => <IconSymbol size={iconSize} name="cloud.rain.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="kikikuru"
        options={{
          title: 'キキクル',
          tabBarIcon: ({ focused }) => <KikikuruTabIcon focused={focused} size={iconSize} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color }) => <IconSymbol size={iconSize} name="paperplane.fill" color={color} />,
        }}
      />
    </Tabs>
  );
}
