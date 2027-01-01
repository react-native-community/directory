import { View } from 'react-native';
import useSWR from 'swr';

import { A, H6Section, Label, P, useLayout } from '~/common/styleguide';
import { Button } from '~/components/Button';
import { VerifiedIcon } from '~/components/Icons';
import { type NpmRegistryVersionData } from '~/types';
import { TimeRange } from '~/util/datetime';
import {
  getNpmAttestationsUrl,
  type NpmAttestationsData,
  parseNpmProvenance,
  SLSA_PROVENANCE_PREDICATE_TYPE,
} from '~/util/provenance';
import tw from '~/util/tailwind';

type Props = {
  registryData: NpmRegistryVersionData;
};

export default function ProvenanceSection({ registryData }: Props) {
  const attestationMetadata = registryData.dist.attestations;
  const isProvenanceAdvertised =
    attestationMetadata?.provenance?.predicateType === SLSA_PROVENANCE_PREDICATE_TYPE;
  const attestationUrl = isProvenanceAdvertised
    ? getNpmAttestationsUrl(registryData.name, registryData.version, attestationMetadata.url)
    : null;

  const { data, error, isLoading } = useSWR<NpmAttestationsData>(
    attestationUrl ?? undefined,
    fetchAttestations,
    {
      dedupingInterval: TimeRange.HOUR * 1000,
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    }
  );
  const { isSmallScreen } = useLayout();

  if (!isProvenanceAdvertised) {
    return null;
  }

  const provenance = parseNpmProvenance(data);

  return (
    <>
      <H6Section id="provenance">Provenance</H6Section>
      <View style={tw`gap-2 rounded-lg border border-default p-4 pt-3.5`}>
        {isLoading ? (
          <Label style={tw`font-light text-secondary`}>Loading provenance details...</Label>
        ) : error || !provenance ? (
          <Label style={tw`font-light text-secondary`}>
            Build provenance details are unavailable.
          </Label>
        ) : (
          <View style={tw`flex flex-col gap-3`}>
            <View style={tw`flex flex-row flex-wrap items-center gap-2`}>
              <View style={tw`flex min-w-0 flex-shrink flex-row items-center gap-2`}>
                <VerifiedIcon style={tw`h-[20px] w-5 flex-shrink-0 text-success`} />
                <P style={tw`min-w-0 flex-shrink`}>
                  {provenance.provider
                    ? `Built and signed on ${provenance.provider}`
                    : 'Build provenance details'}
                </P>
              </View>
              {provenance.buildUrl && (
                <Button
                  href={provenance.buildUrl}
                  containerStyle={tw`ml-auto`}
                  style={tw`border border-default bg-default px-2 py-1`}>
                  <Label style={tw`text-[12px] font-medium`}>View build summary</Label>
                </Button>
              )}
            </View>
            <View
              style={[
                tw`flex flex-row justify-between gap-x-2 gap-y-3`,
                isSmallScreen && tw`flex-col`,
              ]}>
              {provenance.workflowPath && provenance.workflowUrl && (
                <View style={tw`min-w-[50%] flex-col flex-wrap gap-1 self-start`}>
                  <Label style={tw`font-light text-secondary`}>Build file</Label>
                  <A href={provenance.workflowUrl} style={tw`text-xs font-light`}>
                    {provenance.workflowPath}
                  </A>
                </View>
              )}
              {provenance.commit && provenance.commitUrl && (
                <View style={tw`min-w-[25%] flex-col flex-wrap gap-1 self-start`}>
                  <Label style={tw`font-light text-secondary`}>Source commit</Label>
                  <A href={provenance.commitUrl} style={tw`font-light`}>
                    <code className="text-xs">{provenance.commit.slice(0, 12)}</code>
                  </A>
                </View>
              )}
              {provenance.transparencyLogUrl && (
                <View style={tw`min-w-[25%] flex-col flex-wrap gap-1 self-start`}>
                  <Label style={tw`font-light text-secondary`}>Public ledger</Label>
                  <A href={provenance.transparencyLogUrl} style={tw`text-xs font-light`}>
                    Transparency log entry
                  </A>
                </View>
              )}
            </View>
          </View>
        )}
      </View>
    </>
  );
}

async function fetchAttestations(url: string) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to load npm provenance: ${response.status}`);
  }

  return response.json();
}
