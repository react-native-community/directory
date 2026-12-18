import * as Popover from '@radix-ui/react-popover';
import { useRef, useState } from 'react';
import { type ColorValue, ScrollView, TextInput, type TextInputInstance, View } from 'react-native';
import useSWR from 'swr';
import { useDebounce } from 'use-debounce';

import { HoverEffect, Label } from '~/common/styleguide';
import { ArrowIcon } from '~/components/Icons';
import ThreeDotsLoader from '~/components/Package/ThreeDotsLoader';
import SelectorGroupHeader from '~/components/Selector/SelectorGroupHeader';
import SelectorItemHoverEffect from '~/components/Selector/SelectorItemHoverEffect';
import { type PackageVersionsOnlyData } from '~/types';
import { TimeRange } from '~/util/datetime';
import tw from '~/util/tailwind';
import urlWithParams from '~/util/urlWithParams';

type Props = {
  packageName: string;
  selectedVersion?: string;
  setVersion: (selectedVersion: string) => void;
};

export default function PackageVersionSelector({
  packageName,
  selectedVersion,
  setVersion,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebounce(search, 150);
  const inputRef = useRef<TextInputInstance>(null);

  const { data, isLoading } = useSWR<PackageVersionsOnlyData>(
    urlWithParams('/api/proxy/npm-registry-versions', { name: packageName, versionsOnly: true }),
    (url: string) => fetch(url).then(res => res.json()),
    {
      dedupingInterval: TimeRange.HOUR * 1000,
      revalidateOnFocus: false,
    }
  );

  const query = debouncedSearch.trim();
  const filteredVersions = !query
    ? (data?.versions ?? [])
    : (data?.versions ?? []).filter(v => v.includes(query));

  const filteredDistTags = getFilteredDistTags(data, query);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setSearch('');
    } else {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }

  function handleSelect(version: string) {
    setVersion(version);
    setOpen(false);
    setSearch('');
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <HoverEffect
        hoveredStyle={tw`border-palette-gray3 dark:border-[#333842]`}
        pressedStyle={tw`opacity-100`}
        style={tw`border-palette-gray2 dark:border-default`}>
        <Popover.Trigger asChild>
          <View
            role="button"
            style={tw`min-h-8 w-[180px] cursor-pointer justify-center overflow-hidden rounded-lg border border-[inherit] bg-default px-2 dark:bg-dark`}>
            {isLoading ? (
              <View style={tw`scale-75 text-center`}>
                <ThreeDotsLoader />
              </View>
            ) : (
              <View style={tw`flex-row items-center justify-between gap-1.5`}>
                <Label
                  numberOfLines={1}
                  style={[tw`select-none text-[13px]`, !selectedVersion && tw`text-tertiary`]}>
                  {selectedVersion ?? 'Select version'}
                </Label>
                <ArrowIcon
                  style={[
                    tw`h-3 w-4 shrink-0 text-icon`,
                    open
                      ? tw`rotate-270 text-primary-darker dark:text-primary-dark`
                      : tw`rotate-90`,
                    { transition: 'all 0.2s' },
                  ]}
                />
              </View>
            )}
          </View>
        </Popover.Trigger>
      </HoverEffect>
      <Popover.Portal>
        <Popover.Content align="center" sideOffset={6}>
          <View
            style={tw`max-w-68 min-w-32 overflow-hidden rounded-lg border-2 border-palette-gray2 bg-default shadow-lg dark:border-default`}>
            <View style={tw`border-b border-palette-gray2 dark:border-default`}>
              <TextInput
                ref={inputRef}
                value={search}
                onChangeText={setSearch}
                placeholder="Filter versions…"
                style={tw`px-2.5 py-1.5 text-sm text-black outline-0 dark:text-white`}
                autoCorrect={false}
                autoCapitalize="none"
                placeholderTextColor={
                  tw.prefixMatch('dark')
                    ? (tw`text-palette-gray5`.color as ColorValue)
                    : (tw`text-palette-gray3`.color as ColorValue)
                }
              />
            </View>
            <ScrollView
              style={tw`max-h-76 pb-0.5`}
              focusable={false}
              keyboardShouldPersistTaps="handled"
              id="dropdown-list">
              {filteredDistTags && (
                <>
                  <SelectorGroupHeader>Dist tags</SelectorGroupHeader>
                  {filteredDistTags.map(([tag, version]) => (
                    <SelectorItemHoverEffect key={tag} onPressIn={() => handleSelect(tag)}>
                      <View style={tw`px-2.5 py-1.5`}>
                        <Label
                          style={[
                            tw`text-[inherit]`,
                            selectedVersion === tag && tw`text-primary-darker dark:text-primary`,
                          ]}>
                          {tag}
                        </Label>
                        <Label style={tw`text-[10px] font-thin text-secondary`}>{version}</Label>
                      </View>
                    </SelectorItemHoverEffect>
                  ))}
                  {filteredVersions.length > 0 && (
                    <View style={tw`mt-1 border-b border-palette-gray2 dark:border-default`} />
                  )}
                </>
              )}
              {filteredVersions.length > 0 && (
                <>
                  <SelectorGroupHeader>Versions</SelectorGroupHeader>
                  {filteredVersions.map(version => (
                    <SelectorItemHoverEffect key={version} onPressIn={() => handleSelect(version)}>
                      <Label
                        style={[
                          tw`px-2.5 py-1.5 text-[inherit]`,
                          selectedVersion === version && tw`text-primary-darker dark:text-primary`,
                        ]}>
                        {version}
                      </Label>
                    </SelectorItemHoverEffect>
                  ))}
                </>
              )}
              {filteredVersions.length === 0 && !filteredDistTags && (
                <View style={tw`px-2.5 py-3`}>
                  <Label style={tw`text-center font-thin text-secondary`}>No versions match</Label>
                </View>
              )}
            </ScrollView>
          </View>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function getFilteredDistTags(data: PackageVersionsOnlyData | undefined, query: string) {
  if (!data?.['dist-tags']) {
    return null;
  }

  const entries = Object.entries(data['dist-tags']);
  if (!query) {
    return entries;
  }

  const filtered = entries.filter(
    ([tag, version]) => tag.includes(query) || version.includes(query)
  );

  return filtered.length > 0 ? filtered : null;
}
