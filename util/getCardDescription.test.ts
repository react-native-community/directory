import { describe, expect, it } from 'bun:test';

import { getCardDescription } from './getCardDescription';

describe('getCardDescription', () => {
  it('keeps short descriptions', () => {
    expect(getCardDescription('A <Modal/> component for react-native')).toBe(
      'A <Modal/> component for react-native'
    );
    expect(getCardDescription()).toBe('');
  });

  it('ends on a complete sentence when it fills enough space', () => {
    const sentence =
      'Programmable sounds for the web and native apps, synthesised live with Web Audio.';
    expect(getCardDescription(`${sentence} Custom ${'cues and themes '.repeat(10)}`)).toBe(
      sentence
    );
  });

  it('cuts between words', () => {
    const result = getCardDescription('framework adapters, '.repeat(20));
    expect(result).toEndWith('adapters…');
    expect(result.length).toBeLessThanOrEqual(141);
  });

  it('keeps closing brackets before the ellipsis', () => {
    expect(getCardDescription(`${'a'.repeat(126)} (iOS, Web) ${'b'.repeat(40)}`)).toEndWith(
      '(iOS, Web)…'
    );
  });

  it('cuts text without spaces', () => {
    expect(getCardDescription('音'.repeat(100))).toBe(`${'音'.repeat(70)}…`);
  });

  it('removes Markdown and resolves emoji shortcodes', () => {
    expect(getCardDescription(':rocket: A fork of [`expo`](https://expo.dev)')).toBe(
      '🚀 A fork of expo'
    );
    expect(getCardDescription('[![Chat](https://a.b/c.svg)](https://a.b) [![npm](https://a')).toBe(
      ''
    );
  });
});
