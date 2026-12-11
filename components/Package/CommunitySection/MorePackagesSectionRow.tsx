import { LI } from '@expo/html-elements';
import { startCase } from 'es-toolkit/string';
import * as emoji from 'node-emoji';
import { View } from 'react-native';

import { A, Caption, Label, useLayout } from '~/common/styleguide';
import { DownloadIcon, StarIcon, WarningIcon } from '~/components/Icons';
import UserAvatar from '~/components/Package/UserAvatar';
import { Tooltip } from '~/components/Tooltip';
import { type LibraryType } from '~/types';
import { bigNumberFormatter, NUMBER_FORMATTER } from '~/util/strings';
import tw from '~/util/tailwind';

type Props = {
  library: LibraryType;
};

export default function MorePackagesSectionRow({ library }: Props) {
  const { isSmallScreen } = useLayout();
  const { npmPkg, github, unmaintained, npm } = library;
  const ghUsername = library.github.fullName.split('/')[0];

  return (
    <LI key={npmPkg}>
      <A
        href={`/package/${npmPkg}`}
        style={[
          tw`flex flex-row items-center justify-between rounded-lg border border-solid border-palette-gray2 px-4 py-2 no-underline dark:border-default`,
          isSmallScreen && tw`px-3 pt-2`,
        ]}
        hoverStyle={tw`bg-palette-gray1 dark:bg-dark`}>
        <View
          style={[
            tw`flex w-full max-w-full flex-row items-center gap-2`,
            isSmallScreen && tw`flex-col items-start gap-1`,
          ]}>
          {!isSmallScreen && (
            <UserAvatar
              src={`https://github.com/${ghUsername}.png`}
              style={tw`mr-1 size-6 rounded-md border border-solid border-palette-gray2 dark:border-default`}
              alt={`${startCase(ghUsername)} avatar`}
            />
          )}
          <View style={tw`shrink-1 gap-px`}>
            <Caption style={tw`flex flex-shrink-0 items-center gap-1.5 text-sm leading-tight`}>
              {unmaintained && (
                <Tooltip
                  trigger={
                    <View>
                      <WarningIcon style={tw`text-warning-dark dark:text-warning`} />
                    </View>
                  }>
                  Unmaintained
                </Tooltip>
              )}
              {npmPkg}
            </Caption>
            {github.description && (
              <Label
                numberOfLines={isSmallScreen ? undefined : 1}
                style={tw`font-light text-secondary`}>
                {emoji.emojify(github.description)}
              </Label>
            )}
          </View>
          <View
            style={[
              tw`ml-auto flex-row gap-4 text-sm font-light leading-[14px] text-icon`,
              isSmallScreen && tw`ml-0 mt-1`,
            ]}>
            <View style={tw`flex-row items-center gap-1 tabular-nums`}>
              <StarIcon style={tw`size-4 text-tertiary dark:text-palette-gray5`} />
              <span>{NUMBER_FORMATTER.format(github.stats.stars)}</span>
            </View>
            <View style={tw`flex-row items-center gap-1 tabular-nums`}>
              <DownloadIcon style={tw`text-tertiary dark:text-palette-gray5`} />
              <span>{bigNumberFormatter(npm?.downloads ?? 0)}</span>
            </View>
          </View>
        </View>
      </A>
    </LI>
  );
}
