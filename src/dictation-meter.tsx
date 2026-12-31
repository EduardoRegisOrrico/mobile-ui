import { memo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Spinner } from './spinner';
import { Txt } from './text';
import { Icon, useTheme } from './theme';

// What the chat box shows in place of its text while the person dictates (`ComposerBox`'s `meter`): how loud the voice
// is, as bars that come in from the right, and one line for what else there is to say. Both are as high, so the box
// stays as it is from the first word to the text arriving.

const BAR = 3;
const GAP = 3;
const MIN = 3;
const MAX = 26;
/** Kept from a stream of readings: more than any box is wide. */
const MAX_BARS = 120;
const ROW = MAX + 8;
const BUTTON = 30;

/** Bars ease from one reading to the next instead of jumping: a reading comes every 60 to 100 ms. */
const EASE = {
  transitionProperty: ['height', 'opacity'] as ('height' | 'opacity')[],
  transitionDuration: '90ms',
  transitionTimingFunction: 'ease-out',
} as const;

export type MicMeterProps = {
  /** The last reading, from 0 to 1. Each new object adds a bar, also when it is as loud as the one before. */
  level?: { value: number };
  /** Every reading so far, the newest last, for an app that keeps them itself. A new array each time; `level` is then ignored. */
  levels?: number[];
  /** The theme's `ink` when left out. */
  color?: string;
  accessibilityLabel?: string;
};

/** Loud is tall, silence is a dot. It takes the width it is given. */
export const MicMeter = memo(function MicMeter({ level, levels, color, accessibilityLabel = 'Ouvindo' }: MicMeterProps) {
  const { colors: c } = useTheme();
  const [width, setWidth] = useState(0);
  const [heard, setHeard] = useState<number[]>(() => (level ? [level.value] : []));

  // A reading adds its bar during this render: an effect would render once more for each.
  const [last, setLast] = useState(level);
  if (last !== level) {
    setLast(level);
    if (level) setHeard((before) => [...before, level.value].slice(-MAX_BARS));
  }

  const count = Math.max(1, Math.floor((width + GAP) / (BAR + GAP)));
  const recent = (levels ?? heard).slice(-count);
  // What was not heard yet is silence.
  const bars = [...Array<number>(count - recent.length).fill(0), ...recent];

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flexGrow: 1, flexShrink: 1, height: ROW, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: GAP, overflow: 'hidden' }}
    >
      {width > 0 &&
        bars.map((reading, i) => {
          const loud = Math.min(1, Math.max(0, reading));
          return <Animated.View key={i} style={[{ width: BAR, borderRadius: BAR / 2, height: MIN + loud * (MAX - MIN), backgroundColor: color ?? c.ink, opacity: loud > 0.05 ? 1 : 0.35 }, EASE]} />;
        })}
    </View>
  );
});

/** `silent`: it listens and hears nothing. `countdown`: it is about to stop by itself. */
export type DictationPhase = 'starting' | 'transcribing' | 'silent' | 'countdown' | 'failed';

const SAYS: Record<DictationPhase, string> = {
  starting: 'Abrindo o microfone…',
  transcribing: 'Transcrevendo…',
  silent: 'Não estamos ouvindo nada',
  countdown: 'A gravação já vai terminar',
  failed: 'Não deu para transcrever',
};

export type DictationStatusProps = {
  /** Left out, there is nothing to say: only the cancel button, if there is one. */
  phase?: DictationPhase | null;
  /** In place of the phase's own words. */
  message?: string;
  /** Once it `failed`: tries the same recording again. */
  onRetry?: () => void;
  retryLabel?: string;
  /** Once it `failed`: throws the recording away. */
  onDiscard?: () => void;
  /** What a screen reader calls the × then. */
  discardLabel?: string;
  /** In every other phase: gives up the dictation. */
  onCancel?: () => void;
  /** What a screen reader calls the × then. */
  cancelLabel?: string;
};

/** What dictation is doing, in one row as high as `MicMeter`, for an app that transcribes once the recording stops. */
export function DictationStatus({
  phase,
  message,
  onRetry,
  retryLabel = 'Tentar de novo',
  onDiscard,
  discardLabel = 'Descartar o áudio',
  onCancel,
  cancelLabel = 'Cancelar o ditado',
}: DictationStatusProps) {
  const { colors: c, danger, font, radius, size } = useTheme();
  const failed = phase === 'failed';
  const text = message ?? (phase ? SAYS[phase] : undefined);
  const leave = failed ? onDiscard : onCancel;
  if (!text && !leave) return null;
  const color = failed ? danger : phase === 'silent' || phase === 'countdown' ? c.ink : c.inkMuted;
  return (
    <View style={{ minHeight: ROW, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {phase === 'transcribing' && (
        // The words beside it say the same.
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Spinner size={16} strokeWidth={2.5} />
        </View>
      )}
      <Txt variant="caption" numberOfLines={failed ? 2 : 1} accessibilityLiveRegion="polite" style={{ flex: 1, color }}>
        {text}
      </Txt>
      {failed && onRetry && (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 4 }}
          style={({ pressed }) => ({
            minHeight: BUTTON,
            justifyContent: 'center',
            paddingHorizontal: 12,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: c.line,
            backgroundColor: pressed ? c.tint : c.surface,
          })}
        >
          <Txt variant="caption" numberOfLines={1} style={{ fontFamily: font.medium, fontSize: size.caption }}>
            {retryLabel}
          </Txt>
        </Pressable>
      )}
      {leave && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={failed ? discardLabel : cancelLabel}
          onPress={leave}
          hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
          style={({ pressed }) => ({ width: BUTTON, height: BUTTON, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.tint : 'transparent' })}
        >
          <Icon name="close" size={16} color={c.inkSoft} />
        </Pressable>
      )}
    </View>
  );
}
