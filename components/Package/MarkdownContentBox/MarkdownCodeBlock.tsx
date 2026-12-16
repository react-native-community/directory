import { type Theme, useShikiHighlighter } from 'react-shiki';

import { Label } from '~/common/styleguide';
import CopyButton from '~/components/Package/CopyButton';
import { SHIKI_OPTS } from '~/util/shiki';
import tw from '~/util/tailwind';

import { extractCodeBlockFilename } from './utils';

type Props = {
  code: string;
  lang: string;
  theme: Theme;
};

export default function MarkdownCodeBlock({ code, theme, lang }: Props) {
  const { filename, code: codeContent } = extractCodeBlockFilename(code);
  const highlighter = useShikiHighlighter(codeContent, lang, theme, SHIKI_OPTS);

  const className = ['readme-code-block', filename ? 'with-header' : undefined]
    .filter(Boolean)
    .join(' ');

  const copyButton = (
    <CopyButton
      data={codeContent}
      tooltip="Copy code"
      label="Copy code to clipboard"
      style={filename ? tw`top-2.5` : undefined}
    />
  );

  const header = filename && (
    <div
      style={tw`mt-2 flex h-10 items-center rounded-t-md bg-palette-gray2 px-4 pr-12 dark:bg-very-dark`}>
      <Label style={tw`font-mono`}>{filename}</Label>
    </div>
  );

  if (!highlighter) {
    return (
      <div style={tw`relative mt-2`} className={className}>
        {header}
        <pre className="shiki">
          <code>{codeContent}</code>
        </pre>
        {copyButton}
      </div>
    );
  }

  return (
    <div style={tw`relative mt-2`} className={className}>
      {header}
      {highlighter}
      {copyButton}
    </div>
  );
}
