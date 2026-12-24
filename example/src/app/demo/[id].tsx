import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEMOS } from '../../demos';

/** One component alone near the top of the screen, which is also how the pictures in the README are taken. */
export default function DemoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { top } = useSafeAreaInsets();
  const demo = DEMOS.find((each) => each.id === id);
  if (!demo) return null;
  return (
    <View style={{ paddingTop: top + 24, paddingHorizontal: demo.bleed ? 0 : 20 }}>
      <demo.Demo />
    </View>
  );
}
