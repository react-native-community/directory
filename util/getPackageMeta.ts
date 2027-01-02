import { type PageMetaProps } from '~/components/PageMeta';
import { type LibraryType } from '~/types';
import urlWithParams from '~/util/urlWithParams';

type PackagePageProps = {
  packageName: string;
  apiData?: {
    libraries: LibraryType[];
  };
};

type PackageTab = 'versions' | 'score' | 'code';

export function getPackageMeta(
  { apiData, packageName }: PackagePageProps,
  tab?: PackageTab
): PageMetaProps | undefined {
  const library = apiData?.libraries.find(({ npmPkg }) => npmPkg === packageName);

  if (!library) {
    return undefined;
  }

  const { npmPkg, github, npm } = library;
  const path = `package/${npmPkg}`;
  const image = {
    // Version is not used by the endpoint, it makes social platforms refetch the image on release.
    url: urlWithParams('https://reactnative.directory/api/og/package', {
      name: npmPkg,
      v: npm?.latestRelease,
    }),
    alt: `${npmPkg} on React Native Directory`,
    width: 1200,
    height: 630,
  };

  switch (tab) {
    case 'versions':
      return {
        title: `${npmPkg} • Versions`,
        description: `See ${npmPkg} package published versions information and metadata`,
        path: `${path}/versions`,
        image,
      };
    case 'score':
      return {
        title: `${npmPkg} • Score`,
        description: `See ${npmPkg} package directory score details`,
        path: `${path}/score`,
        image,
      };
    case 'code':
      return {
        title: `${npmPkg} • Code`,
        description: `Browse ${npmPkg} package source code`,
        path: `${path}/code`,
        image,
      };
    default:
      return {
        title: npmPkg,
        description:
          github.description || `See ${npmPkg} package detailed information and metadata`,
        path,
        image,
      };
  }
}
