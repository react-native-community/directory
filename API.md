# React Native Directory API

This document describes the server-side JSON API exposed by the React Native Directory.

## Summary of available endpoints

- [`GET /api/libraries`](#get-apilibraries) - list and search libraries (paginated, sorted, filterable)
- [`GET /api/libraries/check`](#get-apilibrariescheck) - return metadata for a list of npm package names
- [`POST /api/libraries/check`](#post-apilibrariescheck) - (deprecated) return metadata for a list of npm package names
- [`GET /api/libraries/statistic`](#get-apilibrariesstatistic) - aggregated statistics about the directory dataset
- [`GET /api/library`](#get-apilibrary) - lookup one or more libraries by npm package name (optionally `check` existence only)
- [`GET /api/library/dependants`](#get-apilibrarydependants) - list directory packages that depend on an npm package
- [`GET /api/proxy/github-funding`](#get-apiproxygithub-funding) - proxy to https://api.github.com/graphql API with baked query for fetching funding data
- [`GET /api/proxy/github-commit-activity`](#get-apiproxygithub-commit-activity) - daily commit activity for a repository's default branch
- [`GET /api/proxy/npm-stat`](#get-apiproxynpm-stat) - proxy to https://npm-stat.com download counts API
- [`GET /api/proxy/unpkg`](#get-apiproxyunpkg) - proxy to https://unpkg.com/ API with redirect handling on server-side

## GET /api/libraries

Return a list of libraries from the dataset. Supports sorting, full-text search, pagination and many filters.

- Method: GET
- Path: `/api/libraries`
- Query parameters, all optional. The possible query parameters represents [`Query` type](https://github.com/react-native-community/directory/blob/main/types/index.ts#L22-L59):
  - `order` - sort key (available sorting keys: `updated`, `added`, `quality`, `popularity`, `downloads`, `issues`, `stars`, `relevance`, `size`, `dependencies`, `released`).
  - `direction` - `ascending` or `descending` (default: `descending`).
  - `search` - full-text search string (`relevance` sorting is used automatically when searching).
  - `owner` - filter by owner name.
  - `dependantsOf` - filter to directory packages that depend on the specified npm package.
  - `topic` - filter by topic or tag.
  - Platform support filters (booleans): `ios`, `android`, `web`, `windows`, `macos`, `expoGo`, `fireos`, `harmony`, `horizon`, `tvos`, `visionos`, `vegaos`.
  - Feature filters (booleans): `hasExample`, `hasImage`, `hasTypes`, `hasSwiftPM`, `hasNativeCode`, `configPlugin`.
  - Quality filters (booleans): `isMaintained`, `isPopular`, `wasRecentlyUpdated`.
  - Architecture filters (booleans): `newArchitecture`, `expoModule`, `nitroModule`, `turboModule`.
  - Skip categories (booleans): `skipLibs`, `skipTools`.
  - Numeric filters: `minPopularity`, `minMonthlyDownloads`.
  - `nightlyProgram` - boolean flag for Nightly Program participation.
  - `dev` - boolean flag to filter out Development Tools only.
  - `bookmarks` - when set, the server reads browser cookie bookmarks and returns only bookmarked libraries (see Notes below).
  - Pagination: `offset` (number, default `0`), `limit` (number, default `20`).

### Notes

- If `search` is provided and `order` is missing or equal to `relevance`, libraries are re-ranked by relevance.
- If `bookmarks` is set, the server uses the cookie stored bookmarks (from `req.headers.cookie`) to filter. Responses with `bookmarks` set are not cached publicly.

### Example

- GET `/api/libraries?search=image&order=downloads&direction=descending&limit=1`

  Response:

  ```json
  {
    "libraries": [
      {
        "githubUrl": "https://github.com/expo/expo/tree/main/packages/expo-image",
        "examples": ["https://docs.expo.dev/versions/latest/sdk/image/#usage"],
        "ios": true,
        "android": true,
        "web": true,
        "tvos": true,
        "expoGo": true,
        "fireos": true,
        "vegaos": "@amazon-devices/expo-image",
        "newArchitecture": true,
        "github": {
          "urls": {
            "repo": "https://github.com/expo/expo",
            "homepage": "https://docs.expo.dev/versions/latest/sdk/image/"
          },
          "stats": {
            "hasIssues": true,
            "hasWiki": true,
            "hasSponsorships": false,
            "hasDiscussions": true,
            "hasProjects": false,
            "hasVulnerabilityAlerts": true,
            "hasTopics": false,
            "updatedAt": "2026-01-27T20:02:58Z",
            "createdAt": "2016-08-15T17:14:25Z",
            "pushedAt": "2026-01-27T20:02:58Z",
            "forks": 10924,
            "issues": 335,
            "subscribers": 351,
            "stars": 47312,
            "dependencies": 1
          },
          "name": "expo-image",
          "fullName": "expo/expo",
          "isPrivate": false,
          "description": "A cross-platform, performant image component for React Native and Expo with Web support",
          "topics": [],
          "license": {
            "name": "MIT License",
            "url": "http://choosealicense.com/licenses/mit/",
            "id": "MDc6TGljZW5zZTEz",
            "key": "mit",
            "spdxId": "MIT"
          },
          "hasTypes": true,
          "newArchitecture": false,
          "isArchived": false,
          "hasReadme": true,
          "hasNativeCode": true,
          "configPlugin": true,
          "moduleType": "expo"
        },
        "npmPkg": "expo-image",
        "npm": {
          "downloads": 5883973,
          "weekDownloads": 1011061,
          "size": 839777,
          "versionsCount": 226,
          "latestRelease": "3.0.11",
          "latestReleaseDate": "2025-12-05T06:50:48.709Z",
          "hasReadme": true
        },
        "score": 90,
        "matchingScoreModifiers": [
          "Very popular",
          "Popular",
          "Known",
          "Recently updated",
          "Has a README file",
          "Has a description",
          "Has vulnerability alerts enabled",
          "Lots of open issues"
        ],
        "popularity": 0.146,
        "topicSearchString": "",
        "matchScore": 425
      }
    ],
    "total": 142
  }
  ```

## GET /api/libraries/check

Return compatibility metadata for a list of npm package names.

- Method: GET
- Path: `/api/libraries/check`
- Query parameters:
  - `packages` - list of npm package names (required).

### Example

- GET `/api/libraries/check?packages=react-native-reanimated,expo-image`

  Response:

  ```json
  {
    "react-native-reanimated": {
      "newArchitecture": "supported"
    },
    "expo-image": {
      "newArchitecture": "supported"
    }
  }
  ```

---

## POST /api/libraries/check

> [!warning]
> This endpoint is deprecated, and will be removed in the future. Use GET request instead.

Return compatibility metadata for a list of npm package names. This endpoint accepts a JSON body with an array of package names and responds with metadata for each package.

- Method: POST
- Path: `/api/libraries/check`
- Body parameters:
  - `packages` - array of npm package names (required).

### Notes

- The request body must be a valid JSON object with a `packages` field.

### Example

- POST `/api/libraries/check` with body `{ "packages": ["react-native-reanimated"] }`

  Response:

  ```json
  {
    "react-native-reanimated": {
      "newArchitecture": "supported"
    }
  }
  ```

---

## GET /api/libraries/statistic

Return aggregated statistics about the library dataset, such as total counts of libraries, downloads, and other metrics.

- Method: GET
- Path: `/api/libraries/statistic`

### Notes

The response also includes distribution arrays used for statistic page. Each entry has a `label` and the number of libraries in that bucket:

- `scoreBuckets` - Directory Score ranges from `0-10` through `90-100`, lower bounds are inclusive, upper bounds are exclusive except that the final range includes scores of 100.
- `dependencyBuckets` - dependency counts grouped as `0`, `1-5`, `6-10`, `11-24`, and `25+`.
- `bundleSizeBuckets` - npm package sizes grouped as `<100 kB`, `100-500 kB`, `500 kB-1 MB`, `1-5 MB`, `5-10 MB`, and `10+ MB`, using decimal units.
- `updateBuckets` - libraries grouped by age of their last GitHub update: `Last week` (up to 7 days), `Last month` (over 7 up to 30 days), `Last 6 months` (over 30 up to 183 days), `Last year` (over 183 up to 365 days), `Last 2 years` (over 365 up to 730 days), and `Unmaintained` (over 730 days or an invalid update date).
- `licenseBuckets` - libraries grouped by SPDX license identifier, with `Other` for unrecognized licenses and `No license` when no license is available.
- `topDependedOnPackages` - up to 10 directory packages with the most dependants among other directory packages, ordered by dependant count descending. Each entry has a package-name `label` and a `count`.

`withExamples` is the number of libraries that provide at least one example. Libraries without dependency or package-size data are included in an `Unknown` bucket for the corresponding distribution. Each bucket entry has a `label` and a `count`.

`newArchitecture` counts libraries that support the New Architecture, including libraries that support only the New Architecture. `newArchitectureOnly` counts that latter subset, and `newArchitectureUnknown` counts libraries whose support is untested.

### Example

- GET `/api/libraries/statistic`

  Response:

  ```jsonc
  {
    "total": 2822,
    "newArchitecture": 2009,
    "newArchitectureOnly": 109,
    "newArchitectureUnknown": 799,
    "downloads": 16472803107,
    "weekDownloads": 3339408318,
    "unmaintained": 908,
    "withTypes": 2110,
    "withNativeCode": 1437,
    "withExamples": 1549,
    "withConfigPlugin": 375,
    "ios": 2668,
    "android": 2654,
    "web": 590,
    "expoGo": 1035,
    "windows": 73,
    "macos": 55,
    "fireos": 1105,
    "harmony": 95,
    "horizon": 4,
    "tvos": 108,
    "visionos": 34,
    "vegaos": 587,
    "packageManager": {
      "bun": 145,
      "pnpm": 311,
      "npm": 544,
      "yarn": 1391,
    },
    "moduleType": {
      "expo": 329,
      "nitro": 165,
      "turbo": 509,
    },
    "lintTools": {
      "oxlint": 158,
      "oxfmt": 152,
      "eslint": 1690,
      "prettier": 1454,
      "biome": 109,
      "commitlint": 760,
    },
    "swiftPM": {
      "supported": 53,
      "unsupported": 1264,
    },
    "scoreBuckets": [
      {
        "label": "0-10",
        "count": 1084,
      },
      // ...
    ],
    "updateBuckets": [
      // ...
    ],
    "dependencyBuckets": [
      {
        "label": "None",
        "count": 1700,
      },
      // ...
    ],
    "bundleSizeBuckets": [
      {
        "label": "<100 kB",
        "count": 1099,
      },
      // ...
    ],
    "licenseBuckets": [
      {
        "label": "MIT",
        "count": 2521,
      },
      // ...
    ],
    "topDependedOnPackages": [
      {
        "label": "expo",
        "count": 387,
      },
      // ...
    ],
  }
  ```

---

## GET /api/library

Lookup one or more libraries by npm package name.
Endpoint can optionally perform a quick `check` to return existence flag only, or when `version` is used as `check` value to return the latest version string when package is present in the directory.

- Method: GET
- Path: `/api/library`
- Query parameters:
  - `name` - npm package name (required).
  - `check` - boolean flag to return existence information only, without full library data.

### Notes

- If `check` is `true`, the response includes only information about existence for the specified package(s).
- If `check` is `version`, the response includes only information about existence for the specified package(s), returning the latest version if package exists.
- If `check` is `false` or not provided, the response includes full library data.

### Example

- GET `/api/library?name=uniwind`

  Response:

  ```json
  {
    "uniwind": {
      "githubUrl": "https://github.com/uni-stack/uniwind/tree/main/packages/uniwind",
      "examples": [
        "https://github.com/uni-stack/uniwind/tree/main/apps/expo-router",
        "https://github.com/uni-stack/uniwind/tree/main/apps/expo-example",
        "https://github.com/uni-stack/uniwind/tree/main/apps/bare"
      ],
      "ios": true,
      "android": true,
      "web": true,
      "expoGo": true,
      "newArchitecture": true,
      "github": {
        "urls": {
          "repo": "https://github.com/uni-stack/uniwind",
          "homepage": "https://uniwind.dev"
        },
        "stats": {
          "hasIssues": true,
          "hasWiki": false,
          "hasSponsorships": false,
          "hasDiscussions": true,
          "hasProjects": true,
          "hasVulnerabilityAlerts": true,
          "hasTopics": true,
          "updatedAt": "2026-02-16T06:41:45Z",
          "createdAt": "2025-07-29T08:10:42Z",
          "pushedAt": "2026-02-16T06:41:45Z",
          "forks": 25,
          "issues": 2,
          "subscribers": 6,
          "stars": 1323,
          "dependencies": 4
        },
        "name": "uniwind",
        "fullName": "uni-stack/uniwind",
        "isPrivate": false,
        "description": "The fastest Tailwind bindings for React Native",
        "topics": ["unistyles", "tailwind", "tailwindcss", "theme", "style"],
        "license": {
          "name": "MIT License",
          "url": "http://choosealicense.com/licenses/mit/",
          "id": "MDc6TGljZW5zZTEz",
          "key": "mit",
          "spdxId": "MIT"
        },
        "hasTypes": false,
        "newArchitecture": false,
        "isArchived": false,
        "hasReadme": true,
        "hasNativeCode": false,
        "configPlugin": false
      },
      "npmPkg": "uniwind",
      "npm": {
        "downloads": 196697,
        "weekDownloads": 28489,
        "size": 635831,
        "versionsCount": 42,
        "latestRelease": "1.3.1",
        "latestReleaseDate": "2026-02-13T10:35:54.904Z",
        "hasReadme": true
      },
      "score": 60,
      "matchingScoreModifiers": [
        "Popular",
        "Known",
        "Recently updated",
        "Has a README file",
        "Has a description",
        "Has vulnerability alerts enabled"
      ],
      "popularity": 0.123,
      "topicSearchString": "unistyles tailwind tailwindcss theme style"
    }
  }
  ```

- GET `/api/library?name=react&check=true`

  Response:

  ```json
  {
    "uniwind": true
  }
  ```

- GET `/api/library?name=react&check=version`

  Response:

  ```json
  {
    "uniwind": "1.5.0"
  }
  ```

---

## GET /api/library/dependants

Return directory packages whose latest npm release depends on the specified package. Runtime, optional, and peer dependencies are included.

- Method: GET
- Path: `/api/library/dependants`
- Query parameters:
  - `name` - npm package name (required).
  - `limit` - maximum number of libraries to return (default `6`, maximum `100`).

### Example

- GET `/api/library/dependants?name=react-native-directory-example-no-dependants&limit=2`

  Response:

  ```json
  {
    "libraries": [],
    "total": 0
  }
  ```

---

## GET /api/proxy/github-funding

Proxy to api.github.com/graphql to fetch project funding data. This endpoint uses baked query, and cannot be used to fetch other data than funding details.

- Method: GET
- Path: `/api/proxy/github-funding`
- Query parameters:
  - `name` - GitHub repository name (required).
  - `owner` - GitHub repository owner (required).

### Notes

- It is subject to the same CORS and rate limiting policies as the original api.github.com/graphql.

### Example

- GET `/api/proxy/github-funding?owner=lodev09&name=react-native-true-sheet`

  Response:

  ```json
  {
    "fundingLinks": [
      {
        "platform": "GITHUB",
        "url": "https://github.com/lodev09"
      },
      {
        "platform": "BUY_ME_A_COFFEE",
        "url": "https://buymeacoffee.com/lodev09"
      }
    ]
  }
  ```

---

## GET /api/proxy/github-commit-activity

Return daily commit counts for the repository's default branch over the past year. GitHub GraphQL does not provide a repository-wide contribution calendar; this endpoint uses `Repository.defaultBranchRef.target` and `Commit.history(since, until).totalCount` to count commits for each day. For monorepo packages, pass the package directory as `path` to count only commits touching files under that directory.

- Method: GET
- Path: `/api/proxy/github-commit-activity`
- Query parameters:
  - `owner` - GitHub repository owner (required).
  - `name` - GitHub repository name (required).
  - `path` - package directory within a monorepo (optional).

### Example

- GET `/api/proxy/github-commit-activity?owner=facebook&name=react`
- GET `/api/proxy/github-commit-activity?owner=react-navigation&name=react-navigation&path=packages%2Fnative`

  The response includes one entry for every day in the chart window; this example is shortened.

  Response:

  ```json
  {
    "days": [
      { "date": "2025-12-15", "count": 2 },
      { "date": "2025-12-16", "count": 0 }
    ],
    "total": 2
  }
  ```

---

## GET /api/proxy/npm-stat

Proxy to npm-stat.com to fetch download counts for the last month. This endpoint is a simple proxy and does not perform any data processing.

- Method: GET
- Path: `/api/proxy/npm-stat`
- Query parameters:
  - `name` - npm package name (required).

### Notes

- It is subject to the same CORS and rate limiting policies as the original npm-stat.com.

### Example

- GET `/api/proxy/npm-stat?name=react`

  Response:

  ```json
  {
    "react-native": {
      "2026-01-18": 319495,
      "2026-01-19": 693157,
      "2026-01-20": 810833,
      "2026-01-21": 837204,
      "2026-01-22": 845437,
      "2026-01-23": 777158,
      "2026-01-24": 378434,
      "2026-01-25": 339869,
      "2026-01-26": 813923,
      "2026-01-27": 888545,
      "2026-01-28": 877008,
      "2026-01-29": 880932,
      "2026-01-30": 855686,
      "2026-01-31": 390039,
      "2026-02-01": 380828,
      "2026-02-02": 853673,
      "2026-02-03": 898431,
      "2026-02-04": 911421,
      "2026-02-05": 935844,
      "2026-02-06": 879993,
      "2026-02-07": 417938,
      "2026-02-08": 403069,
      "2026-02-09": 891276,
      "2026-02-10": 969193,
      "2026-02-11": 942355,
      "2026-02-12": 939358,
      "2026-02-13": 834084,
      "2026-02-14": 390313,
      "2026-02-15": 403198,
      "2026-02-16": 771778
    }
  }
  ```

---

## GET /api/proxy/unpkg

Proxy to unpkg.com to fetch various package file content.

- Method: GET
- Path: `/api/proxy/unpkg.com`
- Query parameters:
  - `name` - npm package name (required).
  - `path` - path to wanted file from the bundle (required).

### Notes

- Redirects returned from unpkg.com are resolve server-side, before returning response.
- Return will be a plain text if file content is accessible, in any other case (i.e. errors) JSON would be returned.

### Example

- GET `/api/proxy/unpkg?name=react-native-safe-area-context&path=README.md`

  Response:

  ```mdx
  ![safearea](https://github.com/user-attachments/assets/d951efe6-4d25-4ff6-b654-7aaf4519829b)

  ### About

  App & Flow is a Montreal-based React Native engineering and consulting studio. We partner with the worldâ€™s top companies and are recommended by [Expo](https://expo.dev/consultants). Need a hand? Letâ€™s build together. team@appandflow.com

  # react-native-safe-area-context

  [![npm](https://img.shields.io/npm/v/react-native-safe-area-context)](https://www.npmjs.com/package/react-native-safe-area-context) ![Supports Android, iOS, web, macOS and Windows](https://img.shields.io/badge/platforms-android%20%7C%20ios%20%7C%20web%20%7C%20macos%20%7C%20windows-lightgrey.svg) ![MIT License](https://img.shields.io/npm/l/react-native-safe-area-context.svg)

  [![JavaScript tests](https://github.com/AppAndFlow/react-native-safe-area-context/workflows/JavaScript%20tests/badge.svg)](https://github.com/AppAndFlow/react-native-safe-area-context/actions/workflows/js.yml) [![iOS build](https://github.com/AppAndFlow/react-native-safe-area-context/workflows/iOS%20build/badge.svg)](https://github.com/AppAndFlow/react-native-safe-area-context/actions/workflows/ios.yml) [![Android build](https://github.com/AppAndFlow/react-native-safe-area-context/workflows/Android%20build/badge.svg)](https://github.com/AppAndFlow/react-native-safe-area-context/actions/workflows/android.yml)

  A flexible way to handle safe area, also works on Android and Web!

  ## Documentation

  Check out our [documentation site](https://appandflow.github.io/react-native-safe-area-context/).

  ## Contributing

  See the [Contributing Guide](CONTRIBUTING.md)
  ```
