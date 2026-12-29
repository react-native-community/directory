import { describe, expect, test } from 'bun:test';

import { type LibraryType } from '~/types';
import { generateLibrariesRss } from '~/util/rss';

function createLibrary(npmPkg: string) {
  return { npmPkg, github: {} } as LibraryType;
}

function getGuids(npmPkgs: string[]) {
  const feed = generateLibrariesRss('Recently Added', '', npmPkgs.map(createLibrary));
  return [...feed.matchAll(/<guid>(.*?)<\/guid>/g)].map(match => match[1]);
}

describe('generateLibrariesRss', () => {
  test('keeps item guids when a new library is added on top', () => {
    const before = getGuids(['library-a', '@scope/library-b']);
    const after = getGuids(['library-new', 'library-a', '@scope/library-b']);

    expect(before).toHaveLength(2);
    expect(after.slice(1)).toEqual(before);
    expect(new Set(after).size).toBe(3);
  });

  test('uses package page URL as item guid', () => {
    expect(getGuids(['@scope/library-b'])).toEqual([
      'https://reactnative.directory/package/@scope/library-b',
    ]);
  });
});
