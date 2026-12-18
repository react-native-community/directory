import SHA256 from 'crypto-js/sha256';
import { View } from 'react-native';

import { A, Caption, Label, useLayout } from '~/common/styleguide';
import { Button } from '~/components/Button';
import {
  CodeBlockIcon,
  DependencyIcon,
  DownloadIcon,
  PackageDownloadIcon,
  PackageSizeIcon,
} from '~/components/Icons';
import TrustedBadge from '~/components/Package/TrustedBadge';
import UserAvatar from '~/components/Package/UserAvatar';
import RelativeTime from '~/components/RelativeTime';
import { Tooltip } from '~/components/Tooltip';
import { type PackageVersionData } from '~/types';
import { formatBytes } from '~/util/formatBytes';
import { bigNumberFormatter, pluralize } from '~/util/strings';
import tw from '~/util/tailwind';
import urlWithParams from '~/util/urlWithParams';

type Props = {
  label?: string;
  time: string;
  versionData: PackageVersionData;
  downloads?: number;
};

export default function VersionBox({ label, time, versionData, downloads = 0 }: Props) {
  const { isSmallScreen, isMobileScreen } = useLayout();

  const urlBase = `https://www.npmjs.com/package/${versionData.name}/v/${versionData.version}`;
  const publisherMetadata = versionData._npmUser?.url ?? versionData._npmUser?.email;

  return (
    <View
      style={[
        tw`flex-row items-center justify-between gap-0.5 rounded-xl border border-palette-gray2 px-4 pb-2.5 pt-2 dark:border-default`,
        isSmallScreen && tw`flex-col items-start justify-start gap-x-2 gap-y-2.5`,
      ]}>
      <View>
        <View style={tw`min-h-4 flex-row flex-wrap items-center gap-1`}>
          {label && <Caption style={tw`tabular-nums`}>{label}</Caption>}
          {label && <Caption style={tw`text-secondary opacity-60`}>{` • `}</Caption>}
          <Caption style={label && tw`tabular-nums text-secondary`}>{versionData.version}</Caption>
          <Caption style={tw`text-secondary opacity-60`}>{` • `}</Caption>
          <Tooltip
            trigger={
              <View>
                <A
                  style={tw`h-[17px] text-icon`}
                  hoverStyle={tw`text-palette-gray4 dark:text-secondary`}
                  href={urlWithParams(`/package/${versionData.name}/code`, {
                    selectedVersion: label ?? versionData.version,
                  })}>
                  <CodeBlockIcon style={tw`mt-px size-4`} />
                </A>
              </View>
            }
            sideOffset={0}>
            <span style={tw`text-[12px]`}>Open this version in code browser</span>
          </Tooltip>
        </View>
        <Label style={tw`flex min-h-4 flex-wrap items-center font-light text-secondary`}>
          Released <RelativeTime time={time} dateOnly /> by
          {versionData._npmUser?.trustedPublisher && <TrustedBadge style={tw`mx-1`} />}
          {publisherMetadata && !versionData._npmUser?.trustedPublisher && (
            <UserAvatar
              src={`https://gravatar.com/avatar/${SHA256(publisherMetadata).toString()}?d=retro`}
              alt={`${versionData._npmUser?.name} avatar`}
              style={tw`relative top-px mx-1 size-3.5 border border-default`}
            />
          )}
          {versionData._npmUser?.name ?? 'Unknown'}
        </Label>
      </View>
      <View
        style={[
          tw`flex-row flex-wrap items-center gap-x-5 gap-y-1.5`,
          isSmallScreen && tw`self-start`,
        ]}>
        <View style={tw`shrink flex-row flex-wrap gap-x-5 gap-y-1.5`}>
          {versionData.dependencies && (
            <View style={[tw`flex-row items-center gap-2.5`, !isSmallScreen && tw`min-w-[110px]`]}>
              <DependencyIcon style={tw`text-palette-gray4 dark:text-pewter`} />
              <View>
                <A style={tw`font-light tabular-nums`} href={`${urlBase}?activeTab=dependencies`}>
                  {Object.keys(versionData.dependencies).length}
                </A>
                <Label style={tw`font-light text-secondary no-underline`}>
                  {pluralize('dependency', Object.keys(versionData.dependencies).length)}
                </Label>
              </View>
            </View>
          )}
          <View style={[tw`flex-row items-center gap-2.5`, !isSmallScreen && tw`min-w-[128px]`]}>
            <DownloadIcon style={tw`text-palette-gray4 dark:text-pewter`} />
            <View>
              <A style={tw`font-light tabular-nums`} href={`${urlBase}?activeTab=versions`}>
                {bigNumberFormatter(downloads)}
              </A>
              <Label style={tw`font-light text-secondary`}>weekly downloads</Label>
            </View>
          </View>
          {versionData?.dist?.unpackedSize && (
            <View style={[tw`flex-row items-center gap-2.5`, !isSmallScreen && tw`min-w-[100px]`]}>
              <PackageSizeIcon style={tw`text-palette-gray4 dark:text-pewter`} />
              <View>
                <A style={tw`font-light tabular-nums`} href={`${urlBase}?activeTab=code`}>
                  {formatBytes(versionData.dist.unpackedSize)}
                </A>
                <Label style={tw`font-light text-secondary`}>package size</Label>
              </View>
            </View>
          )}
        </View>
        {versionData.dist?.tarball && !isMobileScreen && (
          <Tooltip
            sideOffset={0}
            trigger={
              <Button
                style={tw`bg-transparent`}
                containerStyle={tw`h-5`}
                href={versionData.dist.tarball}
                aria-label={`Download ${versionData.version} tarball`}>
                <PackageDownloadIcon style={tw`text-palette-gray4 dark:text-pewter`} />
              </Button>
            }>
            Download tarball
          </Tooltip>
        )}
      </View>
    </View>
  );
}
