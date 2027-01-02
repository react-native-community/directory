import { type PageMetaProps } from '~/components/PageMeta';
import { type LibraryType } from '~/types';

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

  const { npmPkg, github } = library;
  const path = `package/${npmPkg}`;

  switch (tab) {
    case 'versions':
      return {
        title: `${npmPkg} • Versions`,
        description: `See ${npmPkg} package published versions information and metadata`,
        path: `${path}/versions`,
      };
    case 'score':
      return {
        title: `${npmPkg} • Score`,
        description: `See ${npmPkg} package directory score details`,
        path: `${path}/score`,
      };
    case 'code':
      return {
        title: `${npmPkg} • Code`,
        description: `Browse ${npmPkg} package source code`,
        path: `${path}/code`,
      };
    default:
      return {
        title: npmPkg,
        description:
          github.description || `See ${npmPkg} package detailed information and metadata`,
        path,
      };
  }
}
