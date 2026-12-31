import { Image, type ImageSource } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';
import { ATTACHMENT_PREVIEW_HEIGHT, useAttachmentCorner, useAttachmentVariant, type AttachmentVariant } from './composer-box';
import { useMorphRadius } from './glass';
import { PhotoButton } from './photo-viewer';
import { Txt } from './text';
import { Icon, useTheme, type IconName } from './theme';

// What a chat box holds (`ComposerBox`'s `attachments`) and a sent message shows: a photo is only its thumbnail, anything
// else a card with its name and what it is. In the box each has a × on its corner, and that corner follows the box's own.
// A box can also show them large (`preview`), with a quiet × inside the corner.

/** One height for every attachment in a box or a mixed row. */
export const ATTACHMENT_HEIGHT = 56;
/** A photo alone in a message. */
const PHOTO_ALONE = 80;
const CARD_WIDTH = 220;

const BADGE = 22;
/** How far the ×'s middle is from the top and the right of what it removes: just inside the curve of a corner of `radius`. */
const badgeMiddle = (radius: number) => radius * (1 - Math.SQRT1_2) + 2;

/** The theme's `radius.preview` when left out. */
const PREVIEW_RADIUS = 18;
const PREVIEW_BADGE = 17;
const PREVIEW_BADGE_INSET = 6;

/** A `preview`: `ink` thinned to a wash, which glass shows through, what is in it, and the × over its corner. */
function Preview({ children, wash, label, onRemove, disabled }: { children: ReactNode; /** In a light theme and in a dark one. */ wash: [number, number]; label: string; onRemove?: () => void; disabled: boolean }) {
  const { colors: c, onDark, photo, radius, scheme } = useTheme();
  const dark = scheme === 'dark';
  return (
    <Animated.View
      exiting={FadeOut.duration(150)}
      layout={LinearTransition.duration(340)}
      style={{ height: ATTACHMENT_PREVIEW_HEIGHT, borderRadius: radius.preview ?? PREVIEW_RADIUS, borderCurve: 'continuous', overflow: 'hidden' }}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.ink, opacity: wash[dark ? 1 : 0] }]} />
      {children}
      {onRemove && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onRemove}
          hitSlop={8}
          style={({ pressed }) => ({
            position: 'absolute',
            top: PREVIEW_BADGE_INSET,
            right: PREVIEW_BADGE_INSET,
            width: PREVIEW_BADGE,
            height: PREVIEW_BADGE,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: disabled ? 0.4 : 1,
            transform: [{ scale: pressed ? 0.97 : 1 }],
          })}
        >
          {/* Dark in every theme, as it may be over a photo. */}
          <View style={[StyleSheet.absoluteFill, { borderRadius: PREVIEW_BADGE / 2, backgroundColor: photo.stage, opacity: dark ? 0.6 : 0.55 }]} />
          <Icon name="close" size={12} color={onDark} />
        </Pressable>
      )}
    </Animated.View>
  );
}

/** The × sits on the corner's curve, in `brand`, with a `surface` ring that parts it from the picture. */
function Removable({ children, corner, label, onRemove, disabled }: { children: ReactNode; corner: number; label: string; onRemove?: () => void; disabled: boolean }) {
  const { colors: c } = useTheme();
  // No corner is drawn rounder than half of the height.
  const out = badgeMiddle(Math.min(corner, ATTACHMENT_HEIGHT / 2)) - BADGE / 2;
  return (
    <View>
      {children}
      {onRemove && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onRemove}
          hitSlop={10}
          style={{
            position: 'absolute',
            top: out,
            right: out,
            width: BADGE,
            height: BADGE,
            borderRadius: BADGE / 2,
            borderWidth: 2,
            borderColor: c.surface,
            backgroundColor: c.brand,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: disabled ? 0.4 : 1,
          }}
        >
          <Icon name="close" size={11} color={c.brandContrast} />
        </Pressable>
      )}
    </View>
  );
}

export type AttachmentPhotoProps = {
  source: ImageSource;
  name: string;
  /** Alone in a message: 80 instead of 56. Not in a `preview`. */
  big?: boolean;
  /** `preview`: 115 square. What the box asks for (`attachmentVariant`) when left out, and `regular` outside of one. */
  variant?: AttachmentVariant;
  /** A tap opens the photo out of its thumbnail. In a box it usually only waits there with its ×. */
  opens?: boolean;
  /** Shows the ×. */
  onRemove?: () => void;
  disabled?: boolean;
  /** What a screen reader calls the photo, the tap that opens it and the ×. */
  label?: string;
  openLabel?: string;
  removeLabel?: string;
};

/** A photo's thumbnail. */
export function AttachmentPhoto({
  source,
  name,
  big = false,
  variant: own,
  opens = false,
  onRemove,
  disabled = false,
  label = `Foto: ${name}`,
  openLabel = `Abrir a foto ${name}`,
  removeLabel = `Remover ${name}`,
}: AttachmentPhotoProps) {
  const { colors: c, radius } = useTheme();
  const corner = useAttachmentCorner(radius.input);
  const moves = useMorphRadius();
  const asked = useAttachmentVariant();
  if ((own ?? asked) === 'preview') {
    const square = { width: ATTACHMENT_PREVIEW_HEIGHT, height: ATTACHMENT_PREVIEW_HEIGHT };
    const picture = <Image source={source} style={square} contentFit="cover" cachePolicy="memory" accessibilityLabel={label} />;
    const rounded = radius.preview ?? PREVIEW_RADIUS;
    return (
      <Preview wash={[0.06, 0.08]} label={removeLabel} onRemove={onRemove} disabled={disabled}>
        {opens && !disabled ? (
          <PhotoButton source={source} label={name} accessibilityLabel={openLabel} corner={rounded}>
            {picture}
          </PhotoButton>
        ) : (
          picture
        )}
      </Preview>
    );
  }
  const side = big ? PHOTO_ALONE : ATTACHMENT_HEIGHT;
  const image = (
    <Animated.View style={{ width: side, height: side, overflow: 'hidden', borderRadius: corner, borderCurve: 'continuous', borderWidth: 1, borderColor: c.line, backgroundColor: c.tint, ...moves }}>
      <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} cachePolicy="memory" accessibilityLabel={label} />
    </Animated.View>
  );
  return (
    <Removable corner={corner} label={removeLabel} onRemove={onRemove} disabled={disabled}>
      {opens && !disabled ? (
        <PhotoButton source={source} label={name} accessibilityLabel={openLabel} corner={corner}>
          {image}
        </PhotoButton>
      ) : (
        image
      )}
    </Removable>
  );
}

/** Not `toLocaleString`: this one is the same in every JavaScript engine. */
function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export type AttachmentFileProps = {
  name: string;
  /** What it is: "PDF", "Event". */
  kindLabel: string;
  sizeBytes?: number;
  /** Writes `sizeBytes`: "1,4 MB" when left out. */
  formatSize?: (bytes: number) => string;
  /** The line under the name, in place of the kind and the size. */
  subtitle?: string;
  /** The app's own `file` when left out. */
  icon?: IconName;
  /** The theme's `brand` when left out. */
  iconColor?: string;
  /** 24, or 28 in a `preview`, when left out. */
  iconSize?: number;
  /** `preview`: 115 high. What the box asks for (`attachmentVariant`) when left out, and `regular` outside of one. */
  variant?: AttachmentVariant;
  onPress?: () => void;
  /** Shows the ×. */
  onRemove?: () => void;
  disabled?: boolean;
  /** What a screen reader calls the ×. */
  removeLabel?: string;
};

/** A document, or something of the app's own: an icon, a name and what it is, as high as a photo beside it. */
export function AttachmentFile({
  name,
  kindLabel,
  sizeBytes,
  formatSize = fileSize,
  subtitle,
  // Not one of the icons every app must have: only an app that shows files needs it.
  icon = 'file' as string as IconName,
  iconColor,
  iconSize,
  variant: own,
  onPress,
  onRemove,
  disabled = false,
  removeLabel = `Remover ${name}`,
}: AttachmentFileProps) {
  const { colors: c, font, radius, size } = useTheme();
  const corner = useAttachmentCorner(radius.input);
  const moves = useMorphRadius();
  const bytes = sizeBytes === undefined ? undefined : formatSize(sizeBytes);
  const under = subtitle ?? [kindLabel, bytes].filter(Boolean).join(' · ');
  // Rounder in a box that follows the screen: the icon and the words keep clear of the curve and of the ×.
  const round = corner > radius.input;
  const asked = useAttachmentVariant();
  const press = {
    accessible: true,
    accessibilityRole: onPress ? 'button' : 'text',
    accessibilityLabel: [`${kindLabel}: ${name}`, subtitle ?? bytes].filter(Boolean).join(', '),
    accessibilityState: onPress ? { disabled } : undefined,
    disabled: !onPress || disabled,
    onPress,
  } as const;
  if ((own ?? asked) === 'preview') {
    return (
      <Preview wash={[0.06, 0.1]} label={removeLabel} onRemove={onRemove} disabled={disabled}>
        <Pressable
          {...press}
          style={({ pressed }) => ({
            height: ATTACHMENT_PREVIEW_HEIGHT,
            maxWidth: CARD_WIDTH,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingLeft: 8,
            paddingRight: 10,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Icon name={icon} size={iconSize ?? 28} color={iconColor ?? c.brand} />
          <View style={{ flexShrink: 1, minWidth: 0, paddingRight: 8, gap: 1 }}>
            <Txt numberOfLines={1} style={{ fontFamily: font.medium, fontSize: size.caption }}>
              {name}
            </Txt>
            {under ? (
              <Txt variant="caption" tone="muted" numberOfLines={1} style={{ fontSize: size.micro, fontVariant: ['tabular-nums'] }}>
                {under}
              </Txt>
            ) : null}
          </View>
        </Pressable>
      </Preview>
    );
  }
  return (
    <Removable corner={corner} label={removeLabel} onRemove={onRemove} disabled={disabled}>
      <Pressable
        {...press}
        style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
      >
        <Animated.View
          style={{
            height: ATTACHMENT_HEIGHT,
            maxWidth: CARD_WIDTH,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingLeft: round ? 16 : 12,
            paddingRight: round ? 24 : 14,
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.line,
            borderRadius: corner,
            borderCurve: 'continuous',
            ...moves,
          }}
        >
          <Icon name={icon} size={iconSize ?? 24} color={iconColor ?? c.brand} />
          <View style={{ flexShrink: 1 }}>
            <Txt numberOfLines={1} style={{ fontFamily: font.medium, fontSize: size.compact }}>
              {name}
            </Txt>
            {under ? (
              <Txt variant="caption" tone="muted" numberOfLines={1} style={{ fontSize: size.micro }}>
                {under}
              </Txt>
            ) : null}
          </View>
        </Animated.View>
      </Pressable>
    </Removable>
  );
}
