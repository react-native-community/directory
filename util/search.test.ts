import { describe, expect, test } from 'bun:test';

import data from '~/assets/data.json';
import { type DataAssetType, type Query } from '~/types';
import { handleFilterLibraries } from '~/util/search';

const { libraries } = data as DataAssetType;

const BOOLEAN_FILTERS = [
  'hasExample',
  'hasImage',
  'hasTypes',
  'hasSwiftPM',
  'hasNativeCode',
  'configPlugin',
  'isPopular',
  'wasRecentlyUpdated',
  'skipLibs',
  'skipTools',
  'expoModule',
  'nitroModule',
  'turboModule',
] as const;

function countWith(query: Partial<Query>) {
  return handleFilterLibraries({ libraries, support: {}, ...query }).length;
}

describe('handleFilterLibraries boolean filters', () => {
  test.each(BOOLEAN_FILTERS)('%s=true narrows the list', filter => {
    expect(countWith({ [filter]: 'true' })).toBeLessThan(libraries.length);
  });

  test.each(BOOLEAN_FILTERS)('%s=false does not filter the list', filter => {
    expect(countWith({ [filter]: 'false' })).toBe(libraries.length);
  });
});
