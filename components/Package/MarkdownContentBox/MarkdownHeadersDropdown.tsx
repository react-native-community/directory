import * as Popover from '@radix-ui/react-popover';
import { useState } from 'react';
import { FlatList, type ListRenderItemInfo, View } from 'react-native';

import { A, HoverEffect, Label, P } from '~/common/styleguide';
import { Button } from '~/components/Button';
import { TableOfContentsIcon } from '~/components/Icons';
import { Tooltip } from '~/components/Tooltip';
import tw from '~/util/tailwind';

type MarkdownHeader = {
  id: string;
  title: string;
  level: number;
};

export default function MarkdownHeadersDropdown() {
  const [open, setOpen] = useState(false);
  const [headers, setHeaders] = useState<MarkdownHeader[]>([]);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      return;
    }

    const markdownContent = document.getElementById('markdownContentContainer');
    const headingElements =
      markdownContent?.querySelectorAll<HTMLHeadingElement>(
        'h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]'
      ) ?? [];

    setHeaders(
      Array.from(headingElements, heading => ({
        id: heading.id,
        title: heading.textContent?.trim() ?? '',
        level: Number(heading.tagName.slice(1)),
      })).filter(({ title }) => title.length > 0)
    );
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Tooltip
        sideOffset={2}
        trigger={
          <Popover.Trigger asChild>
            <Button
              containerStyle={tw`absolute right-12 top-3`}
              style={tw`bg-transparent`}
              aria-label="Show headings">
              <TableOfContentsIcon style={tw`size-5 text-palette-gray4 dark:text-pewter`} />
            </Button>
          </Popover.Trigger>
        }>
        Show headings
      </Tooltip>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={6} style={{ zIndex: 50 }}>
          <View
            nativeID="markdownHeadersDropdown"
            style={tw`min-w-64 max-w-64 overflow-hidden rounded-lg border-2 border-palette-gray2 pb-0.5 shadow-lg dark:border-default`}>
            <View
              style={tw`flex flex-row items-center gap-1 border-b border-palette-gray2 px-2.5 py-2 dark:border-palette-gray7`}>
              <TableOfContentsIcon style={tw`size-4 text-icon`} />
              <P style={tw`text-xs font-medium text-secondary`}>On this page</P>
            </View>
            <MarkdownHeadersList headers={headers} />
          </View>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function MarkdownHeadersList({ headers }: { headers: MarkdownHeader[] }) {
  if (headers.length === 0) {
    return <P style={tw`px-3 py-2 text-sm text-secondary`}>No headings in this file.</P>;
  }

  return (
    <FlatList
      data={headers}
      keyExtractor={getMarkdownHeaderKey}
      renderItem={renderMarkdownHeader}
      id="markdownHeadersList"
      style={[tw`max-h-88`, { flexGrow: 0 }]}
      contentContainerStyle={tw`pt-0.5`}
    />
  );
}

function getMarkdownHeaderKey(header: MarkdownHeader) {
  return header.id;
}

function renderMarkdownHeader({ item }: ListRenderItemInfo<MarkdownHeader>) {
  return (
    <HoverEffect
      style={tw`mx-0.5 cursor-pointer rounded`}
      hoveredStyle={tw`bg-palette-gray2 dark:bg-palette-gray7`}
      focusable={false}>
      <Popover.Close asChild>
        <A href={`#${item.id}`} target="_self" style={tw`block no-underline`}>
          <Label
            numberOfLines={1}
            style={[
              tw`py-1.25 w-full truncate pr-2.5 font-light text-[inherit]`,
              { paddingLeft: 10 + (item.level - 1) * 6 },
            ]}>
            {item.title}
          </Label>
        </A>
      </Popover.Close>
    </HoverEffect>
  );
}
