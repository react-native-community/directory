import { type LibraryType } from '~/types';
import { getCardDescription } from '~/util/getCardDescription';
import { getNewArchSupportStatus, NewArchSupportStatus } from '~/util/newArchStatus';

const COLORS = {
  background: '#14141a',
  border: '#2a2e36',
  chip: '#1c1c21',
  primary: '#61dafb',
  secondary: '#a2a7ab',
  tertiary: '#767c8e',
  white: '#ffffff',
  warning: '#fbe679',
};

const LOGO_PATH =
  'M12.029 13.03a2.334 2.334 0 002.343-2.325 2.334 2.334 0 00-2.343-2.326 2.334 2.334 0 00-2.343 2.325 2.334 2.334 0 002.343 2.326zM18.88 1.794c-.16-.74-.466-1.183-.851-1.404-.385-.22-.926-.262-1.65-.03-.725.234-1.571.723-2.485 1.46-.35.283-.708.6-1.068.947a27.206 27.206 0 012.225 2.743c1.246.114 2.424.298 3.505.54.123-.483.221-.948.293-1.391.186-1.154.19-2.125.03-2.865zM10.163 1.82c.351.283.708.6 1.068.947A27.215 27.215 0 009.007 5.51a27.564 27.564 0 00-3.506.54c-.123-.483-.22-.948-.292-1.391-.186-1.153-.19-2.125-.031-2.865.16-.74.466-1.183.85-1.403C6.415.17 6.955.128 7.68.36s1.57.722 2.484 1.459zM19.354 7.421a27.05 27.05 0 01-1.281 3.284 27.04 27.04 0 011.28 3.283c.484-.136.939-.284 1.361-.444 1.1-.417 1.95-.9 2.515-1.406.566-.507.8-.992.8-1.433 0-.442-.234-.927-.8-1.434-.565-.506-1.415-.988-2.515-1.405-.422-.16-.877-.309-1.36-.445zM15.05 15.9a27.207 27.207 0 01-2.224 2.742c.36.348.718.664 1.069.947.913.737 1.759 1.227 2.483 1.46.725.232 1.266.19 1.65-.03.386-.221.693-.665.852-1.404.16-.74.155-1.711-.031-2.864-.072-.444-.17-.909-.293-1.392a27.56 27.56 0 01-3.505.54zM9.007 15.9a27.21 27.21 0 002.224 2.742c-.36.348-.717.664-1.068.947-.913.737-1.759 1.227-2.484 1.46-.725.232-1.265.19-1.65-.03-.385-.221-.692-.665-.851-1.404-.16-.74-.155-1.711.031-2.864.071-.444.17-.909.292-1.392a27.56 27.56 0 003.506.54zM4.704 13.988c.329-1.05.758-2.155 1.28-3.283a27.043 27.043 0 01-1.28-3.284c-.483.136-.938.285-1.36.445-1.1.417-1.95.899-2.516 1.405-.565.507-.8.992-.8 1.434 0 .441.235.926.8 1.433.566.507 1.416.989 2.515 1.405.423.16.877.31 1.36.445z';
const CHECK_PATH = 'M18.439 1.443L6.962 12.92.827 6.785 2.24 5.37l4.72 4.72L17.026.03l1.414 1.414z';

const compactNumber = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

type Props = {
  library: LibraryType;
};

export default function PackageCard({ library }: Props) {
  const { npmPkg, github, npm } = library;
  const slashIndex = npmPkg.startsWith('@') ? npmPkg.indexOf('/') + 1 : 0;
  const scope = npmPkg.slice(0, slashIndex);
  const name = npmPkg.slice(slashIndex);
  const description = getCardDescription(github.description);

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
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        padding: '56px 72px 60px',
        backgroundColor: COLORS.background,
        color: COLORS.white,
        fontFamily: 'Optimistic Display',
      }}>
      <svg
        viewBox="0 0 25 22"
        width={620}
        height={546}
        style={{ position: 'absolute', right: -190, top: -130, opacity: 0.06 }}>
        <path d={LOGO_PATH} fill={COLORS.primary} />
      </svg>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <svg viewBox="0 0 25 22" width={42} height={37}>
          <path d={LOGO_PATH} fill={COLORS.primary} />
        </svg>
        <span style={{ fontSize: 28, fontWeight: 700, color: COLORS.primary }}>
          React Native Directory
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 46 }}>
        {scope ? (
          <span style={{ fontSize: 36, color: COLORS.secondary, marginBottom: 2 }}>{scope}</span>
        ) : null}
        <div
          style={{
            display: 'block',
            lineClamp: 2,
            fontSize: getNameSize(name),
            fontWeight: 700,
            lineHeight: 1.12,
            letterSpacing: '-0.02em',
            wordBreak: 'break-word',
          }}>
          {name}
        </div>
        {description ? (
          <div
            style={{
              display: 'block',
              marginTop: 16,
              fontSize: 27,
              lineHeight: 1.35,
              color: COLORS.secondary,
              lineClamp: 2,
              wordBreak: 'break-word',
            }}>
            {/* Avoid leaving a single word on the last line. */}
            {description.replace(/ (\S{1,20})$/, '\u00A0$1')}
          </div>
        ) : null}
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 'auto' }}>
        <StatusChip library={library} />
        {getPlatforms(library).map(platform => (
          <Chip key={platform} label={platform} />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 52, marginTop: 34 }}>
        {stats.map(({ label, value }) => (
          <div key={label} style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                display: 'block',
                maxWidth: 300,
                fontSize: 32,
                fontWeight: 700,
                lineClamp: 1,
                wordBreak: 'break-all',
              }}>
              {value}
            </div>
            <span style={{ fontSize: 21, color: COLORS.tertiary }}>{label}</span>
          </div>
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: 1200,
          height: 12,
          backgroundColor: COLORS.primary,
        }}
      />
    </div>
  );
}

function StatusChip({ library }: Props) {
  if (library.unmaintained) {
    return <Chip label="Unmaintained" color={COLORS.warning} />;
  }
  if (library.dev) {
    return <Chip label="Development Tool" color="#d9c8fa" />;
  }

  switch (getNewArchSupportStatus(library)) {
    case NewArchSupportStatus.NewArchOnly:
      return <Chip label="New Architecture Only" color={COLORS.primary} withCheck />;
    case NewArchSupportStatus.Supported:
      return <Chip label="New Architecture" color={COLORS.primary} withCheck />;
    case NewArchSupportStatus.Unsupported:
      return <Chip label="No New Architecture" color={COLORS.warning} />;
    default:
      return <Chip label="Untested on New Architecture" color={COLORS.secondary} />;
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
        padding: '7px 16px',
        borderRadius: 8,
        border: `2px solid ${color ? `${color}55` : COLORS.border}`,
        backgroundColor: color ? `${color}1a` : COLORS.chip,
        color: color ?? COLORS.white,
        fontSize: 23,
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
  const platforms = [
    library.android ? 'Android' : null,
    library.ios ? 'iOS' : null,
    library.web ? 'Web' : null,
    library.macos ? 'macOS' : null,
    library.tvos ? 'tvOS' : null,
    library.visionos ? 'visionOS' : null,
    library.windows ? 'Windows' : null,
  ].filter((platform): platform is string => !!platform);

  return platforms.length > 5 ? [...platforms.slice(0, 4), `+${platforms.length - 4}`] : platforms;
}

function getNameSize(name: string) {
  if (name.length <= 24) {
    return 80;
  }
  return name.length <= 32 ? 62 : 50;
}
