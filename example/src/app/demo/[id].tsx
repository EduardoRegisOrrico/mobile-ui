import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSetLook } from '@eduardoregisorrico/mobile-ui';
import { DEMOS } from '../../demos';
import { LOOK_NAMES, useLookChoice } from '../../looks';

/**
 * One component alone near the top of the screen, which is also how the pictures in the README are taken. A link may
 * pick what to draw it in: `mobileui://demo/button?look=chalk`, and `&phone=android` for the Android look on an iPhone.
 */
export default function DemoScreen() {
  const { id, look, phone } = useLocalSearchParams<{ id: string; look?: string; phone?: string }>();
  const { choose } = useLookChoice();
  const setPhone = useSetLook();
  const wanted = LOOK_NAMES.find((name) => name === look);
  useEffect(() => {
    if (wanted) choose(wanted);
  }, [wanted, choose]);
  useEffect(() => {
    if (phone === 'ios' || phone === 'android') setPhone(phone);
  }, [phone, setPhone]);
  const { top } = useSafeAreaInsets();
  const demo = DEMOS.find((each) => each.id === id);
  if (!demo) return null;
  return (
    <View style={{ paddingTop: top + 24, paddingHorizontal: demo.bleed ? 0 : 20 }}>
      <demo.Demo />
    </View>
  );
}
