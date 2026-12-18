import { fetch } from 'bun';
import { differenceWith } from 'es-toolkit/array';
import { isEqual } from 'es-toolkit/compat';

import { type LibraryDataEntryType } from '~/types';
import { VALID_ENTRY_KEYS } from '~/util/Constants';
import { isMissingPackageJsonError } from '~/util/errors';
import urlWithParams from '~/util/urlWithParams';

import libraries from '../react-native-libraries.json';

import { fetchGithubData } from './fetch-github-data';
import { fetchNpmDownloadData } from './fetch-npm-download-data';
import { fillNpmName, hasMismatchedPackageData, sleep } from './helpers';

const unmaintainedStatusCache = new Map<string, Promise<boolean>>();

async function isLibraryUnmaintained(
  library: Pick<LibraryDataEntryType, 'unmaintained'>,
  npmPkg: string
): Promise<boolean> {
  if (library.unmaintained) {
    return true;
  }

  const normalizedNpmPkg = npmPkg.toLowerCase().trim();
  const status =
    unmaintainedStatusCache.get(normalizedNpmPkg) ??
    fetch(urlWithParams('https://reactnative.directory/api/library', { name: npmPkg })).then(
      async response => {
        if (!response.ok) {
          throw new Error(
            `Unable to check whether ${npmPkg} is unmaintained from React Native Directory API (${response.status}).`
          );
        }
        const data = (await response.json()) as Record<
          string,
          Pick<LibraryDataEntryType, 'unmaintained'> | undefined
        >;
        return data[normalizedNpmPkg]?.unmaintained === true;
      }
    );
  unmaintainedStatusCache.set(normalizedNpmPkg, status);

  return status;
}

async function makeBaseFileQuery() {
  const result = await fetch(
    'https://raw.githubusercontent.com/react-native-community/directory/main/react-native-libraries.json'
  );
  return (await result.json()) as LibraryDataEntryType[];
}

const mainData = await makeBaseFileQuery();
const modifiedEntries = differenceWith(libraries, mainData, isEqual);
const mainDataWithNpmPkg = mainData.map(fillNpmName);

if (modifiedEntries.length === 0) {
  console.log('✅ There was no data changes detected!');
  process.exit(0);
}

console.log(`🚩️ Detected ${modifiedEntries.length} changes in data entries, validating!`);

const BATCH_SIZE = 5;
const BATCH_DELAY_MS = 2500;

const checkResults = [];

for (let i = 0; i < modifiedEntries.length; i += BATCH_SIZE) {
  const batch = modifiedEntries.slice(i, i + BATCH_SIZE);

  for (const entry of batch) {
    const entryWithNpmData = await fetchNpmDownloadData(fillNpmName(entry));

    if (!entryWithNpmData.npm) {
      console.error(
        `Unable to fetch npm package data for ${entryWithNpmData.npmPkg} package! Please make sure that the package exist in npm registry.`
      );
      console.error(
        `For the new packages recently published for the first time, npm API can return non-existing package error. The resolution here is to wait up to 24h, and then re-trigger the CI workflow.`
      );
      console.error(
        `To check the current API response visit: https://api.npmjs.org/downloads/point/last-month/${entryWithNpmData.npmPkg}`
      );
      checkResults.push(false);
      continue;
    }

    let entryWithGitHubData;
    try {
      entryWithGitHubData = await fetchGithubData(entryWithNpmData, {
        throwOnMissingPackageJson: true,
      });
    } catch (error) {
      if (error instanceof Error && isMissingPackageJsonError(error)) {
        console.error(
          `GitHub directory ${entryWithNpmData.githubUrl} does not contain a package.json file. The githubUrl must point to the package directory.`
        );
        checkResults.push(false);
        continue;
      }

      throw error;
    }

    if (!entryWithGitHubData.github) {
      console.error(
        `Unable to fetch data from ${entryWithGitHubData.githubUrl} repository! Make sure that repository is public, and URL is correct.`
      );
      checkResults.push(false);
      continue;
    }

    if (entryWithGitHubData.github.isPrivate === true) {
      // Some legitimately-published single-package repos keep their root
      // `package.json` `private: true` as a publish guard (they ship a built
      // artifact via CI). For those the extracted name still equals the package
      // npm actually serves, so allow them past this guard. A genuine mislink to
      // an unrelated/monorepo root has a name that differs from (or is absent
      // for) the entry's package and is still rejected below.
      const publishedName = entryWithNpmData.npm?.package;
      const extractedName = entryWithGitHubData.github.name;
      const isLegitPrivate = !!extractedName && !!publishedName && extractedName === publishedName;

      if (!isLegitPrivate) {
        console.error(
          `Extracted 'package.json' from ${entryWithGitHubData.githubUrl} is marked as private! You might be linking to the monorepo/workspace root, instead of wanted package directory.`
        );
        checkResults.push(false);
        continue;
      }
    }

    if (!entryWithGitHubData.github.name) {
      console.error(
        `Extracted 'package.json' from ${entryWithGitHubData.githubUrl} does not contains package name! You might be linking to the monorepo/workspace root, instead of wanted package directory.`
      );
      checkResults.push(false);
      continue;
    }

    if (hasMismatchedPackageData(entryWithGitHubData)) {
      console.error(
        `Package name extracted from 'package.json' at given GitHub repository URL differs with package name in the directory data!`
      );
      console.error(
        `- Supplied package name: ${entryWithGitHubData.npmPkg ?? entryWithGitHubData.githubUrl.split('/').at(-1)}`
      );
      console.error(
        `- Extracted package name: ${entryWithGitHubData.github.name ?? entryWithGitHubData.github.fullName.split('/').at(-1)}`
      );
      console.error(
        `If package is a part of monorepo, 'githubUrl' must point to directory where 'package.json' for a given package resides.`
      );

      checkResults.push(false);
      continue;
    }

    const invalidKeys = Object.keys(entry).filter(key => !VALID_ENTRY_KEYS.has(key));

    if (invalidKeys.length > 0) {
      console.error(
        `Package entry for '${entryWithGitHubData.npmPkg}' contains invalid fields: ${invalidKeys.map(key => `'${key}'`).join(', ')}. Correct or remove the listed keys to fix the definition.`
      );
      checkResults.push(false);
      continue;
    }

    if (mainData.some(({ githubUrl }) => githubUrl === entryWithNpmData.githubUrl)) {
      if (entryWithGitHubData?.alternatives && entryWithGitHubData.alternatives.length > 0) {
        const existingEntry = mainDataWithNpmPkg.find(
          lib => lib.npmPkg === entryWithGitHubData.npmPkg
        );

        if (!existingEntry) {
          console.error(`Cannot set alternatives for the package not listed in the directory.`);
          checkResults.push(false);
          continue;
        }

        if (
          !(await isLibraryUnmaintained(existingEntry, entryWithGitHubData.npmPkg)) &&
          existingEntry.newArchitecture !== false
        ) {
          console.error(
            `Cannot set alternatives for the ${entryWithGitHubData.npmPkg} package which is not marked as unmaintained or not supporting New Architecture.`
          );
          checkResults.push(false);
          continue;
        }
      }
    }

    if (entryWithGitHubData?.alternatives && entryWithGitHubData.alternatives.length > 0) {
      const alternativesChecks = await Promise.all(
        entryWithGitHubData.alternatives.map(async alternative => {
          const alternativeEntry = mainDataWithNpmPkg.find(lib => lib.npmPkg === alternative);
          if (alternativeEntry) {
            if (await isLibraryUnmaintained(alternativeEntry, alternative)) {
              console.error(
                `${alternative} is marked as unmaintained in the directory, so it cannot be defined as an alternative for the package.`
              );
              return false;
            }
          } else {
            const localDataAlternative = libraries.find(
              lib => lib.npmPkg === alternative || lib.githubUrl.endsWith(alternative)
            );
            if (!localDataAlternative) {
              console.error(
                `${alternative} is not listed in the directory, so it cannot be defined as an alternative for the package.`
              );
              return false;
            }
          }
          return true;
        })
      );

      if (alternativesChecks.includes(false)) {
        checkResults.push(false);
        continue;
      }
    }

    checkResults.push(true);
  }

  if (i + BATCH_SIZE < modifiedEntries.length) {
    await sleep(BATCH_DELAY_MS);
  }
}

if (checkResults.some(result => !result)) {
  console.error('\n❌ There were errors spotted during new entries check!');
  process.exit(1);
}

console.log('✅ All checks have passed!');
