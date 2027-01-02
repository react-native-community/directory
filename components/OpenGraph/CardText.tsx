import { CARD_COLORS } from './CardLayout';

type Props = {
  title: string;
  description?: string;
};

export default function CardText({ title, description }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', marginTop: 52 }}>
      <div
        style={{
          display: 'block',
          lineClamp: 2,
          fontSize: getTitleSize(title),
          fontWeight: 700,
          lineHeight: 1.12,
          letterSpacing: '-0.02em',
          wordBreak: 'break-word',
        }}>
        {title}
      </div>
      {description ? (
        <div
          style={{
            display: 'block',
            marginTop: 18,
            fontSize: 27,
            lineHeight: 1.35,
            color: CARD_COLORS.secondary,
            lineClamp: 2,
            wordBreak: 'break-word',
          }}>
          {/* Avoid leaving a single word on the last line. */}
          {description.replace(/ (\S{1,20})$/, '\u00A0$1')}
        </div>
      ) : null}
    </div>
  );
}

function getTitleSize(title: string) {
  if (title.length <= 24) {
    return 80;
  }
  if (title.length <= 31) {
    return 64;
  }
  return title.length <= 39 ? 52 : 56;
}
