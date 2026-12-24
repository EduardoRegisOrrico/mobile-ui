// The chat box grows with the text, from one line up to a cap
// (168), then the field scrolls.

/** Padding above and below the text in `ComposerBox`. */
export const COMPOSER_FIELD_PAD_TOP = 12;
export const COMPOSER_FIELD_PAD_BOTTOM = 4;

/** One line: the input's line height plus the field's padding. */
export function composerFieldMin(lineHeight: number): number {
  return COMPOSER_FIELD_PAD_TOP + lineHeight + COMPOSER_FIELD_PAD_BOTTOM;
}

/** The tallest the field gets before it scrolls. */
export const COMPOSER_FIELD_MAX = 168;

/** Clamp a measured field height (text plus the field's padding) between one line and the cap. */
export function composerFieldHeight(contentHeight: number, lineHeight: number): number {
  const min = composerFieldMin(lineHeight);
  if (!Number.isFinite(contentHeight) || contentHeight <= 0) return min;
  return Math.min(COMPOSER_FIELD_MAX, Math.max(min, Math.ceil(contentHeight)));
}
