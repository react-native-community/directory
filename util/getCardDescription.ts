import * as emoji from 'node-emoji';

// Fits in two lines of the social card, wide characters count as two.
const MAX_WIDTH = 140;
const GRAPHEMES = new Intl.Segmenter();
const MIN_SENTENCE_WIDTH = MAX_WIDTH / 2;

const WIDE_CHARACTER =
  /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6]|\p{Extended_Pictographic}/u;
const SENTENCE_END = /[.!?](?=\s+[\p{Lu}\p{Extended_Pictographic}])|[。！？]/gu;

export function getCardDescription(description?: string) {
  const text = toPlainText(description ?? '');
  const fitting = takeWidth(text, MAX_WIDTH);

  if (fitting === text) {
    return text;
  }

  // Prefer ending on a complete sentence, unless it would leave most of the space empty.
  const sentenceEnd = [...text.matchAll(SENTENCE_END)]
    .map(({ index }) => index + 1)
    .findLast(end => end <= fitting.length);

  if (sentenceEnd && getWidth(text.slice(0, sentenceEnd)) >= MIN_SENTENCE_WIDTH) {
    return text.slice(0, sentenceEnd);
  }

  const isWordComplete = /\s/.test(text[fitting.length]);
  const wordEnd = isWordComplete ? fitting.length : fitting.lastIndexOf(' ');
  // Text without spaces, such as Chinese or long URLs, has to be cut in place.
  const cut = wordEnd > fitting.length / 2 ? fitting.slice(0, wordEnd) : fitting;

  return `${cut.replace(/[\s,;:.\-–—/+&|([{]+$/, '')}…`;
}

function toPlainText(markdown: string) {
  return emoji
    .emojify(markdown)
    .replaceAll(/!\[[^\]]*]\([^)]*(?:\)|$)/g, '')
    .replaceAll(/\[([^\]]*)]\([^)]*(?:\)|$)/g, '$1')
    .replace(/[\s[]+$/, '')
    .replaceAll(/(^|\s)#{1,6}\s+/g, '$1')
    .replaceAll(/`|\*\*/g, '')
    .replaceAll(/\s+/g, ' ')
    .trim();
}

function takeWidth(text: string, maxWidth: number) {
  let result = '';
  let width = 0;

  for (const { segment } of GRAPHEMES.segment(text)) {
    width += getWidth(segment);
    if (width > maxWidth) {
      break;
    }
    result += segment;
  }

  return result;
}

function getWidth(text: string) {
  return [...GRAPHEMES.segment(text)].reduce(
    (width, { segment }) => width + (WIDE_CHARACTER.test(segment) ? 2 : 1),
    0
  );
}
