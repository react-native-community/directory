import { type LibraryType } from '~/types';
import { getCardDescription } from '~/util/getCardDescription';
import { getNewArchSupportStatus, NewArchSupportStatus } from '~/util/newArchStatus';

import CardLayout, { CARD_COLORS } from './CardLayout';
import CardText from './CardText';

const CHECK_PATH = 'M18.439 1.443L6.962 12.92.827 6.785 2.24 5.37l4.72 4.72L17.026.03l1.414 1.414z';

const compactNumber = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

type Props = {
  library: LibraryType;
};

type PackageCardProps = Props & {
  background: string;
};

export default function PackageCard({ library, background }: PackageCardProps) {
  const { npmPkg, github, npm } = library;

  const stats = [
    npm?.weekDownloads && {
      label: 'Weekly downloads',
      value: compactNumber.format(npm.weekDownloads),
    },
    { label: 'Stars', value: compactNumber.format(github.stats.stars) },
    npm?.latestRelease && { label: 'Version', value: npm.latestRelease },
    github.license?.spdxId &&
      github.license.spdxId !== 'NOASSERTION' && {
        label: 'License',
        value: github.license.spdxId,
      },
  ].filter(stat => !!stat);

  return (
    <CardLayout background={background}>
      <CardText title={npmPkg} description={getCardDescription(github.description)} />
      <div style={{ display: 'flex', gap: 10, marginTop: 'auto' }}>
        <StatusChip library={library} />
        {getPlatforms(library).map(platform => (
          <Chip key={platform} label={platform} />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 44, marginTop: 34 }}>
        {stats.map(({ label, value }) => (
          <div key={label} style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                display: 'block',
                maxWidth: 330,
                fontSize: 32,
                fontWeight: 700,
                lineClamp: 1,
                wordBreak: 'break-all',
              }}>
              {value}
            </div>
            <span style={{ fontSize: 21, color: CARD_COLORS.tertiary }}>{label}</span>
          </div>
        ))}
      </div>
    </CardLayout>
  );
}

function StatusChip({ library }: Props) {
  if (library.unmaintained) {
    return <Chip label="Unmaintained" color={CARD_COLORS.warning} />;
  }
  if (library.dev) {
    return <Chip label="Development Tool" color="#d9c8fa" />;
  }

  switch (getNewArchSupportStatus(library)) {
    case NewArchSupportStatus.NewArchOnly:
      return <Chip label="New Architecture Only" color={CARD_COLORS.primary} withCheck />;
    case NewArchSupportStatus.Supported:
      return <Chip label="New Architecture" color={CARD_COLORS.primary} withCheck />;
    case NewArchSupportStatus.Unsupported:
      return <Chip label="No New Architecture" color={CARD_COLORS.warning} />;
    default:
      return <Chip label="Untested on New Architecture" color={CARD_COLORS.secondary} />;
  }
}

type ChipProps = {
  label: string;
  color?: string;
  withCheck?: boolean;
};

function Chip({ label, color, withCheck }: ChipProps) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '7px 13px',
        borderRadius: 8,
        border: `2px solid ${color ? `${color}55` : CARD_COLORS.border}`,
        backgroundColor: color ? `${color}1a` : CARD_COLORS.chip,
        color: color ?? CARD_COLORS.white,
        fontSize: 21,
        whiteSpace: 'nowrap',
      }}>
      {withCheck ? (
        <svg viewBox="0 0 19 13" width={19} height={13}>
          <path d={CHECK_PATH} fill={color} />
        </svg>
      ) : null}
      {label}
    </div>
  );
}

function getPlatforms(library: LibraryType) {
  return [
    library.android ? 'Android' : null,
    library.ios ? 'iOS' : null,
    library.web ? 'Web' : null,
    library.macos ? 'macOS' : null,
    library.tvos ? 'tvOS' : null,
    library.visionos ? 'visionOS' : null,
    library.windows ? 'Windows' : null,
  ].filter((platform): platform is string => !!platform);
}
