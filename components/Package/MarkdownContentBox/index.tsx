import { useRouter } from 'next/router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import useSWR from 'swr';

import { P } from '~/common/styleguide';
import { Button } from '~/components/Button';
import {
  CCFileIcon,
  ChangelogFileIcon,
  ContributingFileIcon,
  EditIcon,
  ReadmeFileIcon,
  RobotIcon,
  SecurityIcon,
} from '~/components/Icons';
import CopyButton from '~/components/Package/CopyButton';
import ThreeDotsLoader from '~/components/Package/ThreeDotsLoader';
import { Tooltip } from '~/components/Tooltip';
import { type LibraryType, type MarkdownTab, type MarkdownTabsType } from '~/types';
import { TimeRange } from '~/util/datetime';
import { parseGitHubUrl } from '~/util/parseGitHubUrl';
import tw from '~/util/tailwind';
import urlWithParams from '~/util/urlWithParams';

import MarkdownContentTab from './MarkdownContentTab';
import MarkdownHeadersDropdown from './MarkdownHeadersDropdown';
import MarkdownRenderer from './MarkdownRenderer';
import {
  DEFAULT_MARKDOWN_TAB,
  MARKDOWN_CONTENT_QUERY_PARAM,
  MARKDOWN_TAB_FILE_NAMES,
  parseMarkdownTab,
} from './utils';

type Props = {
  packageName?: string;
  library?: LibraryType;
  loader?: boolean;
};

export default function MarkdownContentBox({ packageName, library, loader = false }: Props) {
  const router = useRouter();
  const markdownContentBoxRef = useRef<ComponentRef<typeof View>>(null);
  const markdownContentHeaderRef = useRef<ComponentRef<typeof View>>(null);
  const repoUrl = library?.github.urls.repo;

  const contentTabs: MarkdownTab[] = [
    ...(packageName
      ? [
          {
            title: 'Readme' as const,
            Icon: ReadmeFileIcon,
            url: urlWithParams('/api/proxy/unpkg', {
              name: packageName,
              path: MARKDOWN_TAB_FILE_NAMES.Readme,
            }),
          },
        ]
      : []),
    ...(library?.github?.hasChangelog
      ? [
          {
            title: 'Changelog' as const,
            Icon: ChangelogFileIcon,
            ...getTabContentUrls(library, 'Changelog'),
          },
        ]
      : []),
    ...(library?.github?.hasContributing
      ? [
          {
            title: 'Contributing' as const,
            Icon: ContributingFileIcon,
            ...getTabContentUrls(library, 'Contributing'),
          },
        ]
      : []),
    ...(library?.github?.hasAgents
      ? [
          {
            title: 'Agents' as const,
            Icon: RobotIcon,
            ...getTabContentUrls(library, 'Agents'),
          },
        ]
      : []),
    ...(library?.github?.hasCC
      ? [
          {
            title: 'Code of Conduct' as const,
            Icon: CCFileIcon,
            ...getTabContentUrls(library, 'Code of Conduct'),
          },
        ]
      : []),
    ...(library?.github?.hasSecurity
      ? [
          {
            title: 'Security' as const,
            Icon: SecurityIcon,
            ...getTabContentUrls(library, 'Security'),
          },
        ]
      : []),
  ].flat();

  const availableTabs = contentTabs.map(({ title }) => title);
  const routeTab = parseMarkdownTab(router.query[MARKDOWN_CONTENT_QUERY_PARAM], availableTabs);
  const [activeTab, setActiveTab] = useState<MarkdownTabsType>(routeTab);

  const activeContentTab = contentTabs.find(({ title }) => title === activeTab);
  const {
    data: markdownContent,
    error,
    isLoading,
  } = useSWR(
    activeContentTab?.url,
    () => fetchMarkdownContent(activeContentTab?.url, activeContentTab?.fallbackUrl),
    {
      dedupingInterval: TimeRange.MINUTE * 10 * 1000,
      revalidateOnFocus: false,
    }
  );

  const readmeFallbackContent = getReadmeFallbackContent(
    activeTab,
    markdownContent?.content,
    isLoading || loader,
    error
  );
  const noData = (!markdownContent?.content && Boolean(readmeFallbackContent)) || !repoUrl;

  useEffect(() => {
    if (noData || !window.location.hash) {
      return;
    }

    const element = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));

    if (element) {
      const timer = setTimeout(() => {
        const top = element.getBoundingClientRect().top + window.scrollY - 12;
        window.scrollTo({ top, behavior: 'smooth' });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [noData]);

  function scrollContainerToTop(smooth = false) {
    markdownContentBoxRef.current?.measureInWindow((_x, containerTop) => {
      window.scrollTo({
        top: window.scrollY + containerTop,
        behavior: smooth ? 'smooth' : undefined,
      });
    });
  }

  function handleTabChange(nextTab: MarkdownTabsType) {
    if (nextTab === activeTab) {
      scrollContainerToTop(true);
      return;
    }

    setActiveTab(nextTab);

    const header = markdownContentHeaderRef.current;
    const container = markdownContentBoxRef.current;

    if (header && container) {
      header.measureInWindow((_x, headerTop, _width, headerHeight) => {
        container.measureInWindow((_x, containerTop, _width, containerHeight) => {
          const isHeaderSticky =
            Math.abs(headerTop) < 1 &&
            containerTop < headerTop &&
            containerTop + containerHeight > headerTop + headerHeight;

          if (isHeaderSticky) {
            scrollContainerToTop();
          }
        });
      });
    }

    const url = new URL(window.location.href);

    if (nextTab === DEFAULT_MARKDOWN_TAB) {
      url.searchParams.delete(MARKDOWN_CONTENT_QUERY_PARAM);
    } else {
      url.searchParams.set(MARKDOWN_CONTENT_QUERY_PARAM, nextTab);
    }

    url.hash = '';

    void router.replace(`${url.pathname}${url.search}`, undefined, {
      shallow: true,
      scroll: false,
    });
  }

  return (
    <View
      ref={markdownContentBoxRef}
      style={tw`my-2 rounded-xl border border-palette-gray2 text-black dark:border-default dark:text-white`}>
      <View
        ref={markdownContentHeaderRef}
        nativeID="markdownContentHeader"
        style={tw`flex-row flex-wrap items-center gap-x-2 rounded-t-xl border-b border-palette-gray2 pl-1.5 pr-28 dark:border-default`}>
        {contentTabs.map(tab => (
          <MarkdownContentTab
            tab={tab}
            activeTab={activeTab}
            onPress={availableTabs.length > 1 ? handleTabChange : undefined}
            key={`tab-${tab.title.toLocaleLowerCase()}`}
          />
        ))}
        {!noData && markdownContent?.content && (
          <>
            <Tooltip
              sideOffset={2}
              trigger={
                <Button
                  href={getGitHubEditUrl(library, activeTab, markdownContent?.fromRoot ?? false)}
                  openInNewTab
                  containerStyle={tw`absolute right-20 top-3`}
                  style={tw`bg-transparent`}
                  aria-label="Edit this file on GitHub">
                  <EditIcon style={[tw`size-5 text-palette-gray4 dark:text-pewter`]} />
                </Button>
              }>
              Edit this file on GitHub
            </Tooltip>
            <MarkdownHeadersDropdown key={activeTab} />
            <CopyButton
              data={markdownContent?.content}
              tooltip={`Copy ${activeTab}`}
              label={`Copy ${activeTab} to clipboard`}
              style={tw`right-4`}
            />
          </>
        )}
      </View>
      <View style={tw`p-4 pt-3 font-light`}>
        {noData ? (
          <View style={tw`gap-4 py-6`}>
            {isLoading && <ThreeDotsLoader />}
            <P style={tw`text-center`}>{readmeFallbackContent}</P>
          </View>
        ) : (
          <MarkdownRenderer data={markdownContent?.content} library={library} />
        )}
      </View>
    </View>
  );
}

function getReadmeFallbackContent(
  activeTab: string,
  readmeContent?: string | null,
  isLoading?: boolean,
  error?: string
): string | null {
  if (isLoading) {
    return `Loading ${activeTab}…`;
  } else if (readmeContent === '') {
    return `This package does not have a ${activeTab} file.`;
  } else if (readmeContent === null || error) {
    return `Cannot fetch ${activeTab} file content.`;
  }
  return null;
}

type MarkdownContentResult = {
  content: string | null;
  fromRoot: boolean;
};

async function fetchMarkdownContent(
  url?: string,
  fallbackUrl?: string,
  fromRoot = false
): Promise<MarkdownContentResult | null> {
  if (!url) {
    return null;
  }

  const response = await fetch(url);
  if (response.status === 404 && fallbackUrl) {
    return fetchMarkdownContent(fallbackUrl, undefined, true);
  } else if (response.status === 404) {
    return { content: '', fromRoot };
  } else if (response.status === 200) {
    return { content: await response.text(), fromRoot };
  }

  return { content: null, fromRoot };
}

function getTabContentUrls(library: LibraryType, activeTab: MarkdownTabsType) {
  const { isMonorepo } = parseGitHubUrl(library.githubUrl);
  const fileName = MARKDOWN_TAB_FILE_NAMES[activeTab];
  return {
    url: getContentUrl(library, fileName, false),
    fallbackUrl: isMonorepo ? getContentUrl(library, fileName, true) : undefined,
  };
}

function getGitHubEditUrl(library: LibraryType, activeTab: MarkdownTabsType, fromRoot: boolean) {
  const { packagePath, branchName } = parseGitHubUrl(library.githubUrl);
  const packageDirectory = fromRoot || packagePath === '.' ? '' : `${packagePath}/`;

  return `${library.github.urls.repo}/blob/${branchName ?? 'HEAD'}/${packageDirectory}${
    MARKDOWN_TAB_FILE_NAMES[activeTab]
  }`;
}

function getContentUrl(library: LibraryType, fileName: string, fromRoot: boolean) {
  const { packagePath, branchName } = parseGitHubUrl(library.githubUrl);
  const contentPath = !fromRoot && packagePath !== '.' ? `${packagePath}/` : '';
  return `${library.github.urls.repo?.replace('github.com/', 'raw.githubusercontent.com/')}/${branchName ?? 'HEAD'}/${contentPath}${fileName}`;
}
