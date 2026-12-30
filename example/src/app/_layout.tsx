import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { LookProvider, useColors } from '@eduardoregisorrico/mobile-ui';
import { FONTS } from '../fonts';
import { OverTheApp } from '../assistant';
import { LooksProvider, useLookChoice } from '../looks';

function Screens() {
  const c = useColors();
  const dark = useLookChoice().name === 'night';
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.canvas } }} />
      {/* The site has it in its own demo. */}
      {Platform.OS !== 'web' && <OverTheApp />}
    </>
  );
}

export default function Layout() {
  const [ready] = useFonts(FONTS);
  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <LooksProvider>
        <LookProvider mayPreview storageKey="look">
          <Screens />
        </LookProvider>
      </LooksProvider>
    </GestureHandlerRootView>
  );
}
