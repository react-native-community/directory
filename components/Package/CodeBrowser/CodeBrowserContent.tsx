import { type SyntheticEvent, useState } from 'react';
import { Pressable, View } from 'react-native';
import { type Theme } from 'react-shiki';
import useSWR from 'swr';

import { Label, P } from '~/common/styleguide';
import {
  CodeIcon,
  ImageFileIcon,
  MarkdownPreviewIcon,
  TempFileIcon,
  TextFileIcon,
} from '~/components/Icons';
import CopyButton from '~/components/Package/CopyButton';
import MarkdownRenderer from '~/components/Package/MarkdownContentBox/MarkdownRenderer';
import ThreeDotsLoader from '~/components/Package/ThreeDotsLoader';
import { Tooltip } from '~/components/Tooltip';
import rndDark from '~/styles/shiki/rnd-dark.json';
import rndLight from '~/styles/shiki/rnd-light.json';
import { type LibraryType, type UnpkgMeta } from '~/types';
import { getLanguage, IMAGE_FILES, PREVIEW_DISABLED_FILES } from '~/util/codeBrowser';
import { TimeRange } from '~/util/datetime';
import { formatBytes } from '~/util/formatBytes';
import { pluralize } from '~/util/strings';
import tw from '~/util/tailwind';
import urlWithParams from '~/util/urlWithParams';

import CodeBrowserContentFooter from './CodeBrowserContentFooter';
import CodeBrowserContentHeader from './CodeBrowserContentHeader';
import CodeBrowserContentHighlighter from './CodeBrowserContentHighlighter';
import CodeBrowserSettings, { type CodeBrowserSettingsType } from './CodeBrowserSettings';
import DisplayModeButton from './DisplayModeButton';
import DownloadFileButton from './DownloadFileButton';

type Props = {
  isBrowserMaximized: boolean;
  toggleMaximized: () => void;
  selectedVersion: string;
  library: LibraryType;
  filePath: string;
  fileData?: UnpkgMeta['files'][number];
  settings: CodeBrowserSettingsType;
  onSettingsChange: (settings: CodeBrowserSettingsType) => void;
};

export default function CodeBrowserContent({
  isBrowserMaximized,
  toggleMaximized,
  selectedVersion,
  library,
  filePath,
  fileData,
  settings,
  onSettingsChange,
}: Props) {
  const [rawPreview, setRawPreview] = useState(false);
  const [markdownPreview, setMarkdownPreview] = useState(false);
  const [imageData, setImageData] = useState<
    SyntheticEvent<HTMLImageElement>['currentTarget'] | null
  >(null);

  const packageName = library.npmPkg;
  const fileExtension = getLanguage(filePath);
  const isTooBig = Boolean(fileData?.size && fileData.size > 1024 * 1024 * 4);
  const isPreviewDisabled = PREVIEW_DISABLED_FILES.includes(fileExtension) || isTooBig;
  const isImageFile = IMAGE_FILES.includes(fileExtension);
  const isMarkdownFile = ['md', 'mdx'].includes(fileExtension);
  const allowRawPreview = isImageFile && filePath.endsWith('.svg');

  const { data, isLoading } = useSWR<string>(
    !isPreviewDisabled && (!isImageFile || (isImageFile && rawPreview))
      ? urlWithParams('/api/proxy/unpkg', {
          name: packageName,
          version: selectedVersion,
          path: filePath,
        })
      : undefined,
    (url: string) =>
      fetch(url).then(res => {
        if (res.status >= 500) {
          throw new Error(`Failed to fetch "${filePath}" file content: ${res.status}`);
        }

        if (res.status === 200) {
          return res.text();
        }

        return res.json();
      }),
    {
      dedupingInterval: TimeRange.HOUR * 1000,
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    }
  );

  if (isLoading) {
    return (
      <>
        <CodeBrowserContentHeader filePath={filePath}>
          <View style={tw`flex flex-row gap-3`}>
            <DisplayModeButton
              isBrowserMaximized={isBrowserMaximized}
              toggleMaximized={toggleMaximized}
            />
            <CodeBrowserSettings settings={settings} onChange={onSettingsChange} />
          </View>
        </CodeBrowserContentHeader>
        <View style={tw`flex flex-1 items-center justify-center`}>
          <ThreeDotsLoader />
        </View>
        <CodeBrowserContentFooter
          isBrowserMaximized={isBrowserMaximized}
          rightSlot={
            fileData && (
              <Label style={tw`font-light text-secondary`}>
                <span style={tw`font-medium`}>{formatBytes(fileData.size)}</span>
              </Label>
            )
          }
        />
      </>
    );
  }

  if (!isLoading && data && typeof data === 'string') {
    return (
      <>
        <CodeBrowserContentHeader filePath={filePath}>
          <View style={tw`flex flex-row gap-3`}>
            {allowRawPreview && (
              <Tooltip
                trigger={
                  <Pressable onPress={() => setRawPreview(false)}>
                    <ImageFileIcon style={tw`size-5 text-palette-gray4 dark:text-pewter`} />
                  </Pressable>
                }>
                Show image preview
              </Tooltip>
            )}
            {isMarkdownFile && (
              <Tooltip
                trigger={
                  <Pressable onPress={() => setMarkdownPreview(previewMode => !previewMode)}>
                    {markdownPreview ? (
                      <TextFileIcon style={tw`size-5 text-palette-gray4 dark:text-pewter`} />
                    ) : (
                      <MarkdownPreviewIcon style={tw`size-5 text-palette-gray4 dark:text-pewter`} />
                    )}
                  </Pressable>
                }>
                {markdownPreview ? 'Markdown code' : 'Markdown preview'}
              </Tooltip>
            )}
            <DownloadFileButton filePath={filePath} packageName={packageName} />
            <CopyButton
              data={data}
              tooltip="Copy file content"
              label="Copy"
              style={tw`relative right-0 top-0`}
            />
            <DisplayModeButton
              isBrowserMaximized={isBrowserMaximized}
              toggleMaximized={toggleMaximized}
            />
            <CodeBrowserSettings settings={settings} onChange={onSettingsChange} />
          </View>
        </CodeBrowserContentHeader>
        {markdownPreview ? (
          <View
            id="markdownContentWrapper"
            style={[
              tw`bg-default px-6 pb-6 pt-4`,
              { overflowY: 'auto', maxHeight: 'calc(100% - 46px)' },
            ]}>
            <MarkdownRenderer data={data} library={library} linkableHeaders={false} />
          </View>
        ) : (
          <CodeBrowserContentHighlighter
            code={data}
            lang={fileExtension}
            theme={(tw.prefixMatch('dark') ? rndDark : rndLight) as Theme}
            wordWrap={settings.wordWrap}
            showLineNumbers={settings.showLineNumbers}
          />
        )}
        {!markdownPreview && (
          <CodeBrowserContentFooter
            isBrowserMaximized={isBrowserMaximized}
            leftSlot={
              <Label style={tw`font-light text-secondary`}>
                <span style={tw`font-medium`}>{data.split('\n').length}</span>{' '}
                {pluralize('line', data.split('\n').length)}
              </Label>
            }
            rightSlot={
              fileData && (
                <Label style={tw`font-light text-secondary`}>
                  <span style={tw`font-medium`}>{formatBytes(fileData.size)}</span>
                </Label>
              )
            }
          />
        )}
      </>
    );
  }

  return (
    <>
      <CodeBrowserContentHeader filePath={filePath}>
        <View style={tw`flex flex-row gap-3`}>
          {allowRawPreview && !rawPreview && (
            <Tooltip
              trigger={
                <Pressable onPress={() => setRawPreview(true)}>
                  <CodeIcon style={tw`size-5 text-palette-gray4 dark:text-pewter`} />
                </Pressable>
              }>
              Show code
            </Tooltip>
          )}
          {(isPreviewDisabled || isImageFile) && (
            <DownloadFileButton filePath={filePath} packageName={packageName} />
          )}
          <DisplayModeButton
            isBrowserMaximized={isBrowserMaximized}
            toggleMaximized={toggleMaximized}
          />
          <CodeBrowserSettings settings={settings} onChange={onSettingsChange} />
        </View>
      </CodeBrowserContentHeader>
      <View style={tw`flex flex-1 items-center justify-center`}>
        {isImageFile && (
          <>
            <img
              key={filePath}
              src={`https://unpkg.com/${packageName}/${filePath}`}
              alt={filePath}
              style={tw`max-h-full max-w-full`}
              onLoad={(event: SyntheticEvent<HTMLImageElement>) => {
                setImageData(event.currentTarget);
              }}
            />
            {!imageData && <ThreeDotsLoader />}
          </>
        )}
        {!isImageFile && isPreviewDisabled && (
          <View style={tw`flex flex-col items-center gap-1`}>
            <TempFileIcon style={tw`mb-2 size-20 text-tertiary dark:text-accented`} />
            <P>
              {fileData?.size && isTooBig
                ? `This file is too big (${formatBytes(fileData?.size)}), and cannot be previewed.`
                : 'This file cannot be previewed.'}
            </P>
            <Label style={tw`font-normal text-secondary`}>Download file to see it locally.</Label>
          </View>
        )}
        {!isPreviewDisabled && !isImageFile && (
          <P>
            Cannot fetch <code style={tw`text-[90%]`}>&quot;{filePath}&quot;</code> file content.
          </P>
        )}
      </View>
      <CodeBrowserContentFooter
        isBrowserMaximized={isBrowserMaximized}
        leftSlot={
          isImageFile && imageData ? (
            <Label style={tw`font-light text-secondary`}>
              <span style={tw`font-medium`}>{imageData.naturalWidth}</span>px &times;{' '}
              <span style={tw`font-medium`}>{imageData.naturalHeight}</span>px
            </Label>
          ) : undefined
        }
        rightSlot={
          fileData && (
            <Label style={tw`font-light text-secondary`}>
              <span style={tw`font-medium`}>{formatBytes(fileData.size)}</span>
            </Label>
          )
        }
      />
    </>
  );
}
