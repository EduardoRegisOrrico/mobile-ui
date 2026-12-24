import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Switch } from './switch';
import { Txt } from './text';
import { Icon, useTheme, type IconName } from './theme';

/**
 * A grouped list on the canvas (iOS settings style): an optional title above, rows on one
 * surface card (`radius.cardTight`) split by hairlines, an optional note below.
 */
export function ListGroup({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  const { colors: c, leading, radius } = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={{ gap: 6 }}>
      {title && (
        <Txt variant="caption" tone="muted" style={{ paddingHorizontal: 16 }}>
          {title}
        </Txt>
      )}
      <View style={{ backgroundColor: c.surface, borderRadius: radius.cardTight, borderCurve: 'continuous', boxShadow: c.shadow, overflow: 'hidden' }}>
        {rows.map((row, i) => (
          <View key={row.key ?? i}>
            {i > 0 && <View style={{ height: 1, backgroundColor: c.line, marginLeft: 16 }} />}
            {row}
          </View>
        ))}
      </View>
      {footer && (
        <Txt variant="caption" tone="muted" style={{ paddingHorizontal: 16, lineHeight: leading.caption }}>
          {footer}
        </Txt>
      )}
    </View>
  );
}

type RowProps = {
  label: string;
  detail?: string;
  /** A line icon by name, or an element (a channel's own mark). */
  icon?: IconName | ReactElement;
  onPress?: () => void;
  /** A chevron: the row opens another screen. */
  chevron?: boolean;
  /** A check mark: the row is the chosen option of a list. */
  checked?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  /** A switch instead of a press. */
  value?: boolean;
  onValueChange?: (next: boolean) => void;
};

/** One row of a ListGroup: a press, a choice (check mark) or a switch (`Switch`: Apple's on iPhone, ours on Android). */
export function ListRow({ label, detail, icon, onPress, chevron, checked, destructive, disabled, value, onValueChange }: RowProps) {
  const { colors: c, danger, font, size } = useTheme();
  const ink = destructive ? danger : c.ink;
  const isSwitch = onValueChange !== undefined;
  const body = (pressed: boolean) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: pressed ? c.tint : 'transparent', opacity: disabled ? 0.5 : 1 }}>
      {typeof icon === 'string' ? <Icon name={icon} size={18} color={destructive ? danger : c.inkSoft} /> : icon}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontFamily: font.regular, fontSize: size.body, color: ink }}>{label}</Txt>
        {detail && (
          <Txt variant="caption" tone="muted" selectable>
            {detail}
          </Txt>
        )}
      </View>
      {isSwitch && <Switch value={Boolean(value)} onValueChange={onValueChange} disabled={disabled} accessibilityLabel={label} />}
      {checked && <Icon name="check" size={16} color={c.brand} />}
      {chevron && <Icon name="chevronRight" size={13} color={c.inkMuted} />}
    </View>
  );
  if (isSwitch || !onPress) return body(false);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: checked, disabled }} disabled={disabled} onPress={onPress}>
      {({ pressed }) => body(pressed)}
    </Pressable>
  );
}

/** A detail as iPhone lists an event's: the field in `caption` over its value in `body` (an event's facts, a visit, a registration). */
export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 10, gap: 2 }}>
      <Txt variant="caption" tone="muted">
        {label}
      </Txt>
      <Txt selectable variant="body">
        {value}
      </Txt>
    </View>
  );
}
