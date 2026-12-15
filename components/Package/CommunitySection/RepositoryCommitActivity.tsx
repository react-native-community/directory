import { View } from 'react-native';
import useSWR from 'swr';

import { A, H6Section, Label, useLayout } from '~/common/styleguide';
import EntityCounter from '~/components/Package/EntityCounter';
import { type ActivityResponse } from '~/types';
import { TimeRange } from '~/util/datetime';
import { bigNumberFormatter } from '~/util/strings';
import tw from '~/util/tailwind';

import { RepositoryCommitActivityChart } from './ReporisotryCommitActivityChart';

type Props = {
  fullName: string;
  path?: string;
};

export default function RepositoryCommitActivity({ fullName, path }: Props) {
  const { isSmallScreen } = useLayout();
  const [owner, name] = fullName.split('/');
  const pathQuery = path ? `&path=${encodeURIComponent(path)}` : '';
  const { data, error, isLoading } = useSWR<ActivityResponse>(
    `/api/proxy/github-commit-activity?owner=${encodeURIComponent(owner)}&name=${encodeURIComponent(name)}${pathQuery}`,
    async (url: string) => {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Unable to fetch GitHub commit activity.');
      }
      return response.json();
    },
    {
      dedupingInterval: TimeRange.HOUR * 1000,
      revalidateOnFocus: false,
    }
  );

  return (
    <>
      <H6Section style={[tw`flex gap-1.5`, !isSmallScreen && tw`mt-3`]}>
        Commit activity
        {data && !isLoading && <EntityCounter count={bigNumberFormatter(data.total ?? 0)} />}
        <A href={`https://github.com/${fullName}/commits`} style={tw`ml-auto`}>
          <Label style={tw`font-light`}>View commits</Label>
        </A>
      </H6Section>
      {!isLoading && (error || !data) ? (
        <View style={tw`flex-row flex-wrap items-baseline gap-1`}>
          <Label>Could not load commit activity.</Label>
          <A href={`https://github.com/${fullName}/commits`}>
            <Label>View commits on GitHub</Label>
          </A>
        </View>
      ) : (
        <RepositoryCommitActivityChart days={data?.days ?? []} isLoading={isLoading} />
      )}
    </>
  );
}
