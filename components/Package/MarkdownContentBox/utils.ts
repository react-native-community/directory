import { kebabCase } from 'es-toolkit/string';

import { type MarkdownTabsType } from '~/types';

export const MARKDOWN_CONTENT_QUERY_PARAM = 'tab';
export const DEFAULT_MARKDOWN_TAB: MarkdownTabsType = 'Readme';

export const MARKDOWN_TAB_FILE_NAMES = {
  Readme: 'README.md',
  Changelog: 'CHANGELOG.md',
  Contributing: 'CONTRIBUTING.md',
  'Code of Conduct': 'CODE_OF_CONDUCT.md',
  Security: 'SECURITY.md',
  Agents: 'AGENTS.md',
} satisfies Record<MarkdownTabsType, string>;
export const MARKDOWN_TABS = Object.keys(MARKDOWN_TAB_FILE_NAMES) as Array<
  keyof typeof MARKDOWN_TAB_FILE_NAMES
>;

const FILE_NAME_RE = /^(?:[\w.-]+[\\/])*[\w.-]+\.[\w.-]+$/;
const COMMENT_RE = /^\s*(?:\/\/|#|<!--|\/\*)\s*(?:filename\s*:\s*)?(.+?)\s*(?:\*\/|-->)?\s*$/i;

export function extractCodeBlockFilename(code: string) {
  const firstLineEnd = code.indexOf('\n');
  const firstLine = (firstLineEnd === -1 ? code : code.slice(0, firstLineEnd)).replace(/\r$/, '');
  const comment = firstLine.match(COMMENT_RE);
  const filename = comment?.[1];

  if (!filename || /^(?:https?:)?\/\//i.test(filename) || !FILE_NAME_RE.test(filename)) {
    return { filename: undefined, code };
  }

  return {
    filename,
    code: firstLineEnd === -1 ? '' : code.slice(firstLineEnd + 1),
  };
}

export function isValidMarkdownTab(
  value?: string | string[],
  availableTabs: readonly MarkdownTabsType[] = MARKDOWN_TABS
): value is MarkdownTabsType {
  return typeof value === 'string' && availableTabs.includes(value as MarkdownTabsType);
}

export function parseMarkdownTab(
  value?: string | string[],
  availableTabs: readonly MarkdownTabsType[] = MARKDOWN_TABS
): MarkdownTabsType {
  if (isValidMarkdownTab(value, availableTabs)) {
    return value;
  }

  return availableTabs.includes(DEFAULT_MARKDOWN_TAB)
    ? DEFAULT_MARKDOWN_TAB
    : (availableTabs[0] ?? DEFAULT_MARKDOWN_TAB);
}

export function createSlugger() {
  const used = new Map<string, number>();

  return function getSlug(text: string) {
    const base = kebabCase(text);
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };
}
