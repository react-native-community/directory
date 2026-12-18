import { partition } from 'es-toolkit/array';
import { View } from 'react-native';

import { A, Caption, P } from '~/common/styleguide';
import { FILTER_MODULE_TYPE } from '~/components/Filters/helpers';
import {
  ConfigPluginIcon,
  DependencyIcon,
  DownloadIcon,
  ExamplesIcon,
  EyeIcon,
  ForkIcon,
  IssueIcon,
  LicenseIcon,
  LintToolsIcon,
  ModuleIcon,
  NativeCodeIcon,
  NightlyTestIcon,
  PackageManagerIcon,
  PackageSizeIcon,
  StarIcon,
  SwiftIcon,
  TypeScriptIcon,
  WebIcon,
} from '~/components/Icons';
import { ConfigPluginContent } from '~/components/Library/ConfigPlugin';
import { Tooltip } from '~/components/Tooltip';
import { type LibraryDataEntryType, type LibraryType, type MetadataEntryType } from '~/types';
import { formatBytes } from '~/util/formatBytes';
import { formatLintTools, formatPackageManager, pluralize } from '~/util/strings';
import { getSwiftPMSupport } from '~/util/swiftPMStatus';
import tw from '~/util/tailwind';
import urlWithParams from '~/util/urlWithParams';

import { DirectoryScore } from './DirectoryScore';

type Props = {
  library: LibraryType;
  secondary?: boolean;
  skipExamples?: boolean;
};

const linkStyle = tw`text-[15px] font-light -outline-offset-1`;

function generateData({
  github,
  score,
  npm,
  npmPkg,
  matchingScoreModifiers,
}: LibraryType): MetadataEntryType[] {
  return [
    {
      id: 'score',
      icon: <DirectoryScore score={score} matchingScoreModifiers={matchingScoreModifiers} />,
      content: (
        <A target="_self" href={`/package/${npmPkg}/score`} style={linkStyle}>
          Directory Score
        </A>
      ),
    },
    npm?.downloads
      ? {
          id: 'downloads',
          icon: <DownloadIcon style={tw`h-4.5 w-4 text-icon`} />,
          content: (
            <A
              href={`https://www.npmjs.com/package/${npmPkg}`}
              style={linkStyle}
              containerStyle={{ textOverflow: 'ellipsis' }}>
              {npm.downloads.toLocaleString()} monthly downloads
            </A>
          ),
        }
      : null,
    {
      id: 'star',
      icon: <StarIcon style={tw`text-icon`} />,
      content: (
        <P style={tw`text-[15px] font-light`}>
          {github.stats.stars.toLocaleString()} {pluralize('star', github.stats.stars)}
        </P>
      ),
    },
    github.stats?.dependencies !== undefined
      ? {
          id: 'dependencies',
          icon: <DependencyIcon style={tw`size-5.5 text-icon`} />,
          content: (
            <A
              href={`https://www.npmjs.com/package/${npmPkg}?activeTab=dependencies`}
              style={linkStyle}>
              {`${github.stats.dependencies} ${pluralize('dependency', github.stats?.dependencies ?? 0)}`}
            </A>
          ),
        }
      : null,
    npm?.size
      ? {
          id: 'size',
          icon: <PackageSizeIcon style={tw`text-icon`} />,
          content: (
            <A href={`https://www.npmjs.com/package/${npmPkg}?activeTab=code`} style={linkStyle}>
              {`${formatBytes(npm.size)} package size`}
            </A>
          ),
        }
      : null,
    github.stats.forks
      ? {
          id: 'forks',
          icon: <ForkIcon style={tw`text-icon`} />,
          content: (
            <A href={`${github.urls.repo}/network/members`} style={linkStyle} aria-label="Forks">
              {github.stats.forks.toLocaleString()}
            </A>
          ),
          tooltip: 'Forks',
        }
      : null,
    github.stats.subscribers
      ? {
          id: 'subscribers',
          icon: <EyeIcon style={tw`text-icon`} />,
          content: (
            <P style={tw`text-[15px] font-light`} aria-label="Watchers">
              {github.stats.subscribers.toLocaleString()}
            </P>
          ),
          tooltip: 'Watchers',
        }
      : null,
    github.stats.issues
      ? {
          id: 'issues',
          icon: <IssueIcon style={tw`text-icon`} />,
          content: (
            <A href={`${github.urls.repo}/issues`} style={linkStyle} aria-label="Issues">
              {github.stats.issues.toLocaleString()}
            </A>
          ),
          tooltip: 'Issues',
        }
      : null,
  ];
}

function generateSecondaryData(library: LibraryType, skipExamples: boolean): MetadataEntryType[] {
  const { github, examples, nightlyProgram } = library;
  const configPlugin = library.configPlugin ?? library.github.configPlugin;

  const iconColor = [
    tw`text-tertiary`,
    skipExamples && tw`text-palette-gray5`,
    tw`dark:text-pewter`,
  ];
  const paragraphStyles = [tw`text-[13px] font-light`, !skipExamples && tw`text-secondary`];
  const hoverStyle = tw`text-hover decoration-palette-gray4`;

  return [
    github.urls.homepage
      ? {
          id: 'web',
          icon: <WebIcon style={iconColor} />,
          content: (
            <A href={github.urls.homepage} style={paragraphStyles} hoverStyle={hoverStyle}>
              Website
            </A>
          ),
        }
      : null,
    github.license
      ? {
          id: 'license',
          icon: <LicenseIcon style={iconColor} />,
          content:
            github.license.name === 'Other' ? (
              <P style={paragraphStyles}>Unrecognized License</P>
            ) : (
              <A href={github.license.url} style={paragraphStyles} hoverStyle={hoverStyle}>
                {github.license.name}
              </A>
            ),
        }
      : null,
    github.hasNativeCode
      ? {
          id: 'nativeCode',
          icon: <NativeCodeIcon style={iconColor} />,
          content: <P style={paragraphStyles}>Native code</P>,
        }
      : null,
    configPlugin
      ? {
          id: 'configPlugin',
          icon: <ConfigPluginIcon style={iconColor} />,
          content: (
            <ConfigPluginContent
              configPlugin={configPlugin}
              hoverStyle={hoverStyle}
              linkStyles={paragraphStyles}
              paragraphStyles={paragraphStyles}
            />
          ),
          tooltip: getConfigPluginText(configPlugin),
        }
      : null,
    nightlyProgram
      ? {
          id: 'nightlyProgram',
          icon: <NightlyTestIcon style={iconColor} />,
          content: (
            <A
              href={urlWithParams('https://react-native-community.github.io/nightly-tests/', {
                q: library.npmPkg,
              })}
              style={paragraphStyles}
              hoverStyle={hoverStyle}>
              Nightly Program
            </A>
          ),
          tooltip: 'Package is tested against nightly React Native releases.',
        }
      : null,
    skipExamples && github.moduleType
      ? {
          id: 'moduleType',
          icon: <ModuleIcon style={iconColor} />,
          content: (
            <P style={paragraphStyles}>
              {
                FILTER_MODULE_TYPE.find(
                  ({ param }) => param === `${library.github.moduleType}Module`
                )?.title
              }
            </P>
          ),
        }
      : null,
    github.hasTypes
      ? {
          id: 'types',
          icon: <TypeScriptIcon style={iconColor} />,
          content: <P style={paragraphStyles}>TypeScript Types</P>,
        }
      : null,
    getSwiftPMSupport(library)
      ? {
          id: 'swiftpm',
          icon: <SwiftIcon style={iconColor} />,
          content: <P style={paragraphStyles}>Swift Package Manager</P>,
        }
      : null,
    !skipExamples && examples?.length
      ? {
          id: 'examples',
          icon: <ExamplesIcon style={iconColor} />,
          content: (
            <>
              <Caption style={paragraphStyles}>Examples: </Caption>
              {examples.map((example, index) => (
                <A
                  key={example}
                  href={example}
                  style={[...paragraphStyles, tw`ml-0.5 mr-1 text-[13px]`]}
                  hoverStyle={hoverStyle}>
                  #{index + 1}
                </A>
              ))}
            </>
          ),
        }
      : null,
    skipExamples && github.packageManager
      ? {
          id: 'packageManager',
          icon: <PackageManagerIcon style={iconColor} />,
          content: <P style={paragraphStyles}>{formatPackageManager(github.packageManager)}</P>,
          tooltip: 'Package manager',
        }
      : null,
    skipExamples && (github?.lintTools?.length ?? 0) > 0
      ? {
          id: 'lintTools',
          icon: <LintToolsIcon style={iconColor} />,
          content: (
            <P style={paragraphStyles}>{github.lintTools?.map(formatLintTools).join(', ')}</P>
          ),
          tooltip: 'Lint tools',
        }
      : null,
  ];
}

function MetaData({ library, secondary, skipExamples = false }: Props) {
  if (secondary) {
    const data = generateSecondaryData(library, skipExamples).filter(
      (entry): entry is NonNullable<MetadataEntryType> => !!entry
    );
    return (
      <>
        {data.map(({ id, icon, content, tooltip }, i) => {
          const component = (
            <View
              key={id}
              style={{
                ...(i + 1 !== data.length ? tw`mb-2 overflow-hidden` : {}),
                ...tw`mb-0 max-h-5 min-h-5 flex-row items-center pr-[3px]`,
                width: 'fit-content',
              }}>
              <View style={tw`mr-1 min-w-[22px] items-center`}>{icon}</View>
              {content}
            </View>
          );

          return tooltip ? (
            <Tooltip key={id} sideOffset={-2} side="left" delayDuration={250} trigger={component}>
              {tooltip}
            </Tooltip>
          ) : (
            component
          );
        })}
      </>
    );
  } else {
    const data = generateData(library).filter(entry => !!entry);
    const [bottomData, listData] = partition<NonNullable<MetadataEntryType>>(data, ({ id }) => {
      return ['forks', 'subscribers', 'issues'].includes(id);
    });
    return (
      <>
        {listData.map(({ id, icon, content }, i) => (
          <View
            key={id}
            style={[
              tw`flex-row items-center`,
              i + 1 !== data.length && tw`mb-2 min-h-[22px] overflow-hidden`,
            ]}>
            <View style={tw`mr-[7px] min-w-[22px] items-center`}>{icon}</View>
            {content}
          </View>
        ))}
        <View style={tw`flex-row items-center gap-4`}>
          {bottomData.map(({ id, icon, content, tooltip }) => (
            <View key={id} style={tw`flex-row items-center`}>
              <Tooltip
                key={id}
                sideOffset={2}
                delayDuration={250}
                trigger={<View style={tw`mr-[7px] min-w-[22px] items-center`}>{icon}</View>}>
                {tooltip}
              </Tooltip>
              {content}
            </View>
          ))}
        </View>
      </>
    );
  }
}

export default MetaData;

function getConfigPluginText(configPlugin: LibraryDataEntryType['configPlugin']) {
  if (typeof configPlugin === 'string') {
    return `Expo config plugin available as a separate package`;
  } else if (configPlugin) {
    return 'Expo config plugin included';
  }
}
