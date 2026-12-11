import Link from 'next/link';
import { useState } from 'react';
import { View } from 'react-native';

import { P } from '~/common/styleguide';
import CheckBox from '~/components/CheckBox';
import { XIcon } from '~/components/Icons';
import { type FilterParamsType, type Query } from '~/types';
import tw from '~/util/tailwind';
import urlWithQuery from '~/util/urlWithQuery';

type Props = {
  query: Query;
  filterParam: FilterParamsType;
  basePath?: string;
};

export function ToggleLink({ query, filterParam, basePath = '/packages' }: Props) {
  const [isHovered, setHovered] = useState(false);

  const value = query[filterParam.param];
  const isSelected = !!value;
  const isFalsy = value === 'false';
  const nextValue = isFalsy ? undefined : isSelected ? 'false' : 'true';

  return (
    <Link
      href={urlWithQuery(basePath, {
        ...query,
        [filterParam.param]: nextValue,
        offset: null,
      })}
      style={tw`my-1 mr-4 no-underline`}>
      <View
        style={tw`cursor-pointer flex-row items-center`}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}>
        <CheckBox
          value={isSelected}
          style={[
            isFalsy && tw`border-error bg-error`,
            isHovered && tw`border-primary-dark`,
            isHovered && isFalsy && tw`border-error`,
          ]}
          Icon={isFalsy ? XIcon : undefined}
        />
        <P style={[tw`text-sm font-light leading-[18px]`, isHovered && tw`text-hover`]}>
          {filterParam.title}
        </P>
      </View>
    </Link>
  );
}
