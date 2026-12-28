import { type NextApiRequest, type NextApiResponse } from 'next';

import data from '~/assets/data.json';
import dependants from '~/assets/dependants.json';
import { type DataAssetType, type StatisticBucketType, type StatisticResultType } from '~/types';
import { DEFAULT_RESPONSE_CACHE_HEADER } from '~/util/Constants';
import { TimeRange } from '~/util/datetime';
import { getNewArchSupportStatus, NewArchSupportStatus } from '~/util/newArchStatus';
import { getSwiftPMSupport } from '~/util/swiftPMStatus';

const DATASET = data as DataAssetType;
const DEPENDANTS = dependants as Record<string, string[]>;

const SCORE_BUCKET_LABELS = Array.from({ length: 10 }, (_, index) => {
  const lower = index * 10;
  return `${lower}-${lower + 10}`;
});

const DEPENDENCY_BUCKETS = [
  { label: 'None', min: 0, max: 0 },
  { label: '1-5', min: 1, max: 5 },
  { label: '6-10', min: 6, max: 10 },
  { label: '11-24', min: 11, max: 24 },
  { label: '25+', min: 25, max: Number.POSITIVE_INFINITY },
];
const BUNDLE_SIZE_BUCKETS = [
  { label: '<100 kB', min: 0, max: 99_999 },
  { label: '100-500 kB', min: 100_000, max: 499_999 },
  { label: '500 kB-1 MB', min: 500_000, max: 999_999 },
  { label: '1-5 MB', min: 1_000_000, max: 4_999_999 },
  { label: '5-10 MB', min: 5_000_000, max: 9_999_999 },
  { label: '10+ MB', min: 10_000_000, max: Number.POSITIVE_INFINITY },
];
const UPDATE_BUCKET_RANGES = [
  { label: 'Last week', maxDays: 7 },
  { label: 'Last month', maxDays: 30 },
  { label: 'Last 6 months', maxDays: 183 },
  { label: 'Last year', maxDays: 365 },
  { label: 'Last 2 years', maxDays: 730 },
];
const UPDATE_BUCKET_LABELS = [...UPDATE_BUCKET_RANGES.map(({ label }) => label), 'Unmaintained'];

export default function handler(_: NextApiRequest, res: NextApiResponse) {
  const result: StatisticResultType = {
    total: 0,
    newArchitecture: 0,
    newArchitectureOnly: 0,
    newArchitectureUnknown: 0,
    downloads: 0,
    weekDownloads: 0,
    unmaintained: 0,
    withTypes: 0,
    withNativeCode: 0,
    withExamples: 0,
    withConfigPlugin: 0,
    ios: 0,
    android: 0,
    web: 0,
    expoGo: 0,
    windows: 0,
    macos: 0,
    fireos: 0,
    harmony: 0,
    horizon: 0,
    tvos: 0,
    visionos: 0,
    vegaos: 0,
    packageManager: {
      bun: 0,
      pnpm: 0,
      npm: 0,
      yarn: 0,
    },
    moduleType: {
      expo: 0,
      nitro: 0,
      turbo: 0,
    },
    lintTools: {
      oxlint: 0,
      oxfmt: 0,
      eslint: 0,
      prettier: 0,
      biome: 0,
      commitlint: 0,
    },
    swiftPM: {
      supported: 0,
      unsupported: 0,
    },
    scoreBuckets: createBuckets(SCORE_BUCKET_LABELS),
    dependencyBuckets: createBuckets([...DEPENDENCY_BUCKETS.map(({ label }) => label), 'Unknown']),
    bundleSizeBuckets: createBuckets([...BUNDLE_SIZE_BUCKETS.map(({ label }) => label), 'Unknown']),
    updateBuckets: createBuckets(UPDATE_BUCKET_LABELS),
    licenseBuckets: [],
    topDependedOnPackages: [],
  };

  const currentTime = Date.now();
  const libraryNames = new Set(DATASET.libraries.map(library => library.npmPkg.toLowerCase()));

  DATASET.libraries.forEach(library => {
    result.total++;
    incrementBucket(result.licenseBuckets, getLicenseLabel(library.github.license));
    incrementUpdateBucket(result.updateBuckets, library.github.stats.updatedAt, currentTime);
    const scoreBucketIndex = Math.min(Math.max(Math.floor(library.score / 10), 0), 9);
    result.scoreBuckets[scoreBucketIndex].count++;
    incrementRangeBucket(
      result.dependencyBuckets,
      DEPENDENCY_BUCKETS,
      library.github.stats.dependencies
    );
    incrementRangeBucket(result.bundleSizeBuckets, BUNDLE_SIZE_BUCKETS, library.npm?.size);

    const newArchStatus = getNewArchSupportStatus(library);

    if (
      [NewArchSupportStatus.Supported, NewArchSupportStatus.NewArchOnly].includes(newArchStatus)
    ) {
      result.newArchitecture++;
    }

    if (newArchStatus === NewArchSupportStatus.NewArchOnly) {
      result.newArchitectureOnly++;
    } else if (newArchStatus === NewArchSupportStatus.Untested) {
      result.newArchitectureUnknown++;
    }

    if (library.npm?.downloads) {
      result.downloads += library.npm.downloads;
    }

    if (library.npm?.weekDownloads) {
      result.weekDownloads += library.npm.weekDownloads;
    }

    if (library.unmaintained === true) {
      result.unmaintained++;
    }

    if (library.github.hasTypes) {
      result.withTypes++;
    }

    if (library.github.hasNativeCode) {
      result.withNativeCode++;
    }

    if (library.examples?.length) {
      result.withExamples++;
    }

    if (library.configPlugin || library.github.configPlugin) {
      result.withConfigPlugin++;
    }

    if (library.ios) {
      result.ios++;

      const hasSwiftPMSupport = getSwiftPMSupport(library);

      if (library.github.hasNativeCode) {
        if (hasSwiftPMSupport) {
          result.swiftPM.supported++;
        } else {
          result.swiftPM.unsupported++;
        }
      }
    }

    if (library.android) {
      result.android++;
    }

    if (library.web) {
      result.web++;
    }

    if (library.expoGo) {
      result.expoGo++;
    }

    if (library.windows) {
      result.windows++;
    }

    if (library.macos) {
      result.macos++;
    }

    if (library.fireos) {
      result.fireos++;
    }

    if (library.harmony) {
      result.harmony++;
    }

    if (library.horizon) {
      result.horizon++;
    }

    if (library.tvos) {
      result.tvos++;
    }

    if (library.visionos) {
      result.visionos++;
    }

    if (library.vegaos) {
      result.vegaos++;
    }

    library.github.lintTools?.forEach(tool => {
      result.lintTools[tool]++;
    });

    if (library.github.moduleType) {
      if (library.github.moduleType === 'expo') {
        result.moduleType.expo++;
      } else if (library.github.moduleType === 'nitro') {
        result.moduleType.nitro++;
      } else if (library.github.moduleType === 'turbo') {
        result.moduleType.turbo++;
      }
    }

    if (library.github.packageManager) {
      if (library.github.packageManager.includes('bun')) {
        result.packageManager.bun++;
      } else if (library.github.packageManager.includes('pnpm')) {
        result.packageManager.pnpm++;
      } else if (library.github.packageManager.includes('npm')) {
        result.packageManager.npm++;
      } else if (library.github.packageManager.includes('yarn')) {
        result.packageManager.yarn++;
      }
    }
  });

  result.topDependedOnPackages = DATASET.libraries
    .map(library => {
      const packageName = library.npmPkg.toLowerCase();
      const dependants = new Set(
        (DEPENDANTS[packageName] ?? []).filter(
          dependant =>
            dependant.toLowerCase() !== packageName && libraryNames.has(dependant.toLowerCase())
        )
      );

      return { label: library.npmPkg, count: dependants.size };
    })
    .filter(({ count }) => count > 0)
    .toSorted((left, right) => right.count - left.count || left.label.localeCompare(right.label))
    .slice(0, 10);

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', DEFAULT_RESPONSE_CACHE_HEADER);
  res.statusCode = 200;

  res.json(result);
}

function createBuckets(labels: string[]): StatisticBucketType[] {
  return labels.map(label => ({ label, count: 0 }));
}

function incrementBucket(buckets: StatisticBucketType[], label: string) {
  const bucket = buckets.find(entry => entry.label === label);

  if (bucket) {
    bucket.count++;
  } else {
    buckets.push({ label, count: 1 });
  }
}

function getLicenseLabel(license?: DataAssetType['libraries'][number]['github']['license']) {
  if (!license) {
    return 'No license';
  }

  return license.key === 'other' || license.spdxId === 'NOASSERTION'
    ? 'Other'
    : (license.spdxId ?? license.name);
}

function incrementRangeBucket(
  buckets: StatisticBucketType[],
  ranges: { label: string; min: number; max: number }[],
  value?: number
) {
  const rangeIndex =
    typeof value === 'number' && Number.isFinite(value)
      ? ranges.findIndex(range => value >= range.min && value <= range.max)
      : -1;
  const bucketIndex = rangeIndex === -1 ? buckets.length - 1 : rangeIndex;

  buckets[bucketIndex].count++;
}

function incrementUpdateBucket(
  buckets: StatisticBucketType[],
  updatedAt: Date | string,
  currentTime: number
) {
  const updatedTime = new Date(updatedAt).getTime();

  if (!Number.isFinite(updatedTime)) {
    buckets[buckets.length - 1].count++;
    return;
  }

  const daysAgo = (currentTime - updatedTime) / (TimeRange.DAY * 1000);
  const rangeIndex = UPDATE_BUCKET_RANGES.findIndex(range => daysAgo <= range.maxDays);
  const bucketIndex = rangeIndex === -1 ? UPDATE_BUCKET_RANGES.length : rangeIndex;

  buckets[bucketIndex].count++;
}
