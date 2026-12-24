import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ListGroup, ListRow, Txt, useTabBarSpace } from '@eduardoregisorrico/mobile-ui';
import { DEMOS } from '../../demos';

export default function Components() {
  const { top } = useSafeAreaInsets();
  const end = useTabBarSpace();
  return (
    <ScrollView contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 16, paddingBottom: end + 16, gap: 16 }}>
      <Txt variant="display" accessibilityRole="header">Components</Txt>
      <ListGroup>
        {DEMOS.map(({ id, title, names }) => (
          <ListRow key={id} label={title} detail={names.join(', ')} chevron onPress={() => router.push({ pathname: '/demo/[id]', params: { id } })} />
        ))}
      </ListGroup>
    </ScrollView>
  );
}
