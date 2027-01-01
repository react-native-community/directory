export const SLSA_PROVENANCE_PREDICATE_TYPE = 'https://slsa.dev/provenance/v1';

const NPM_ATTESTATIONS_PATH = '/-/npm/v1/attestations/';
const GITHUB_COMMIT_PATTERN = /^(?:[a-f\d]{40}|[a-f\d]{64})$/i;

type ProvenanceDetails = {
  provider?: string;
  repositoryUrl?: string;
  commit?: string;
  commitUrl?: string;
  workflowPath?: string;
  workflowUrl?: string;
  buildUrl?: string;
  transparencyLogUrl?: string;
};

type JsonValue = string | number | boolean | null | JsonObject | JsonValue[];
type JsonObject = { [key: string]: JsonValue | undefined };

export type NpmAttestationsData = JsonValue;

export function getNpmAttestationsUrl(
  packageName: string,
  version: string,
  url?: string
): string | null {
  const parsed = httpsUrl(url, 'registry.npmjs.org');
  if (!parsed?.pathname.startsWith(NPM_ATTESTATIONS_PATH)) {
    return null;
  }

  try {
    const suffix = parsed.pathname.slice(NPM_ATTESTATIONS_PATH.length);
    return decodeURIComponent(suffix) === `${packageName}@${version}` ? parsed.href : null;
  } catch {
    return null;
  }
}

export function parseNpmProvenance(data?: NpmAttestationsData): ProvenanceDetails | null {
  const attestations = record(data)?.attestations;
  if (!Array.isArray(attestations)) {
    return null;
  }

  for (const value of attestations) {
    const attestation = record(value);
    if (attestation?.predicateType !== SLSA_PROVENANCE_PREDICATE_TYPE) {
      continue;
    }

    const bundle = record(attestation.bundle);
    const payload = record(bundle?.dsseEnvelope)?.payload;
    const predicate = record(decodeStatement(payload)?.predicate);
    const build = record(predicate?.buildDefinition);
    if (!build) {
      continue;
    }

    const workflow = record(record(build.externalParameters)?.workflow);
    const repositoryUrl = githubRepository(workflow?.repository);
    const path = workflow?.path;
    const rawRef = workflow?.ref;
    const ref =
      typeof rawRef === 'string' ? rawRef.replace(/^refs\/(?:heads|tags)\//, '') : undefined;
    const run = record(predicate?.runDetails);
    const builder = record(run?.builder)?.id;
    const source = sourceCommit(build.resolvedDependencies);
    const details: ProvenanceDetails = {};

    if (
      builder === 'https://github.com/actions/runner' ||
      builder === 'https://github.com/actions/runner/github-hosted'
    ) {
      details.provider = 'GitHub Actions';
    }

    if (repositoryUrl) {
      details.repositoryUrl = repositoryUrl;
    }

    if (source) {
      details.commit = source.commit;
      if (repositoryUrl && source.repositoryUrl === repositoryUrl) {
        details.commitUrl = `${repositoryUrl}/commit/${source.commit}`;
      }
    }

    if (safePath(path, /^[A-Za-z\d_.@/-]+$/) && path.startsWith('.github/workflows/')) {
      details.workflowPath = path;
      if (repositoryUrl && safePath(ref, /^[A-Za-z\d_./-]+$/)) {
        const blobPath = `${ref}/${path}`.split('/').map(encodeURIComponent).join('/');
        details.workflowUrl = `${repositoryUrl}/blob/${blobPath}`;
      }
    }

    const invocationId = record(run?.metadata)?.invocationId;
    const buildUrl = githubRunUrl(repositoryUrl, invocationId);
    if (buildUrl) {
      details.buildUrl = buildUrl;
    }

    const entries = record(bundle?.verificationMaterial)?.tlogEntries;
    const logIndex = firstLogIndex(entries);
    if (logIndex !== undefined) {
      details.transparencyLogUrl = `https://search.sigstore.dev/?logIndex=${logIndex}`;
    }

    return details;
  }

  return null;
}

function record(value?: JsonValue): JsonObject | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : undefined;
}

function httpsUrl(value: JsonValue | undefined, hostname: string): URL | null {
  if (typeof value !== 'string') {
    return null;
  }

  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      url.hostname === hostname &&
      !url.port &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
      ? url
      : null;
  } catch {
    return null;
  }
}

function decodeStatement(payload?: JsonValue): JsonObject | undefined {
  if (typeof payload !== 'string') {
    return undefined;
  }

  try {
    const base64 = payload.replaceAll('-', '+').replaceAll('_', '/');
    if (!/^[A-Za-z\d+/]*={0,2}$/.test(base64)) {
      return undefined;
    }

    const decoded = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    const bytes = Uint8Array.from(decoded, char => char.charCodeAt(0));
    return record(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return undefined;
  }
}

function githubRepository(value?: JsonValue): string | null {
  const url = httpsUrl(value, 'github.com');
  if (!url) {
    return null;
  }

  try {
    const parts = decodeURIComponent(url.pathname).split('/').filter(Boolean);
    if (parts.length !== 2) {
      return null;
    }

    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');

    return validSegment(owner) && validSegment(repo) ? `https://github.com/${owner}/${repo}` : null;
  } catch {
    return null;
  }
}

function validSegment(part: string) {
  return /^[A-Za-z\d_.-]+$/.test(part) && part !== '.' && part !== '..';
}

function safePath(value: JsonValue | undefined, pattern: RegExp): value is string {
  return (
    typeof value === 'string' &&
    pattern.test(value) &&
    value.split('/').every(part => part && part !== '.' && part !== '..')
  );
}

function sourceCommit(value?: JsonValue) {
  if (!Array.isArray(value)) {
    return null;
  }

  for (const item of value) {
    const dependency = record(item);
    const commit = record(dependency?.digest)?.gitCommit;
    if (typeof commit !== 'string' || !GITHUB_COMMIT_PATTERN.test(commit)) {
      continue;
    }

    const uri = dependency?.uri;
    const gitUrl = typeof uri === 'string' && uri.startsWith('git+') ? uri.slice(4) : '';
    const separator = gitUrl.lastIndexOf('@');
    const repoUrl = separator > 0 ? gitUrl.slice(0, separator) : gitUrl;
    return { commit, repositoryUrl: githubRepository(repoUrl) };
  }

  return null;
}

function githubRunUrl(repo: string | null, value?: JsonValue): string | null {
  const url = httpsUrl(value, 'github.com');
  if (!repo || !url) {
    return null;
  }

  const path = new URL(repo).pathname;
  const suffix = url.pathname.slice(path.length);
  return url.pathname.startsWith(`${path}/`) &&
    /^\/actions\/runs\/\d+(?:\/attempts\/\d+)?$/.test(suffix)
    ? url.href
    : null;
}

function firstLogIndex(value?: JsonValue): string | number | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  for (const entry of value) {
    const index = record(entry)?.logIndex;
    if (
      (typeof index === 'number' && Number.isSafeInteger(index) && index >= 0) ||
      (typeof index === 'string' && /^\d+$/.test(index))
    ) {
      return index;
    }
  }

  return undefined;
}
