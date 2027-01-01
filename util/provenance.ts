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
  if (typeof url !== 'string') {
    return null;
  }

  try {
    const parsedUrl = new URL(url);
    const packageVersion = decodeURIComponent(
      parsedUrl.pathname.slice(NPM_ATTESTATIONS_PATH.length)
    );

    if (
      parsedUrl.protocol !== 'https:' ||
      parsedUrl.hostname !== 'registry.npmjs.org' ||
      parsedUrl.port ||
      parsedUrl.username ||
      parsedUrl.password ||
      parsedUrl.search ||
      parsedUrl.hash ||
      !parsedUrl.pathname.startsWith(NPM_ATTESTATIONS_PATH) ||
      packageVersion !== `${packageName}@${version}`
    ) {
      return null;
    }

    return parsedUrl.href;
  } catch {
    return null;
  }
}

export function parseNpmProvenance(data?: NpmAttestationsData): ProvenanceDetails | null {
  if (!isRecord(data) || !Array.isArray(data.attestations)) {
    return null;
  }

  for (const attestation of data.attestations as JsonValue[]) {
    if (!isRecord(attestation) || attestation.predicateType !== SLSA_PROVENANCE_PREDICATE_TYPE) {
      continue;
    }

    const bundle = attestation.bundle;
    const dsseEnvelope =
      isRecord(bundle) && isRecord(bundle.dsseEnvelope) ? bundle.dsseEnvelope : null;

    if (!dsseEnvelope || typeof dsseEnvelope.payload !== 'string') {
      continue;
    }

    const statement = decodeStatement(dsseEnvelope.payload);

    if (!isRecord(statement) || !isRecord(statement.predicate)) {
      continue;
    }

    const predicate = statement.predicate;
    const buildDefinition = predicate.buildDefinition;

    if (!isRecord(buildDefinition)) {
      continue;
    }

    const workflow = getWorkflow(buildDefinition);
    const repositoryUrl = workflow && getGithubRepositoryUrl(workflow.repository);
    const workflowPath = workflow && getSafeWorkflowPath(workflow.path);
    const workflowRef = workflow && getSafeWorkflowRef(workflow.ref);
    const sourceCommit = getSourceCommit(buildDefinition.resolvedDependencies);
    const details: ProvenanceDetails = {};
    const provider = getBuilderName(predicate.runDetails);

    if (provider) {
      details.provider = provider;
    }

    if (repositoryUrl) {
      details.repositoryUrl = repositoryUrl;
    }

    if (sourceCommit) {
      details.commit = sourceCommit.commit;

      if (repositoryUrl && sourceCommit.repositoryUrl === repositoryUrl) {
        details.commitUrl = `${repositoryUrl}/commit/${sourceCommit.commit}`;
      }
    }

    if (workflowPath) {
      details.workflowPath = workflowPath;

      if (repositoryUrl && workflowRef) {
        details.workflowUrl = `${repositoryUrl}/blob/${encodePath(workflowRef)}/${encodePath(workflowPath)}`;
      }
    }

    const buildUrl = getGithubActionsRunUrl(repositoryUrl, predicate.runDetails);

    if (buildUrl) {
      details.buildUrl = buildUrl;
    }

    const transparencyLogUrl = getTransparencyLogUrl(bundle);

    if (transparencyLogUrl) {
      details.transparencyLogUrl = transparencyLogUrl;
    }

    return details;
  }

  return null;
}

function decodeStatement(payload: string): JsonValue {
  try {
    const base64 = payload.replaceAll('-', '+').replaceAll('_', '/');

    if (!/^[A-Za-z\d+/]*={0,2}$/.test(base64)) {
      return null;
    }

    const decoded = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    const bytes = Uint8Array.from(decoded, character => character.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as JsonValue;
  } catch {
    return null;
  }
}

function getWorkflow(buildDefinition: JsonObject): JsonObject | null {
  const externalParameters = buildDefinition.externalParameters;

  if (!isRecord(externalParameters) || !isRecord(externalParameters.workflow)) {
    return null;
  }

  return externalParameters.workflow;
}

function getGithubRepositoryUrl(value?: JsonValue): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  try {
    const url = new URL(value);
    const path = decodeURIComponent(url.pathname);
    const segments = path.split('/').filter(Boolean);

    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'github.com' ||
      url.port ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      segments.length !== 2
    ) {
      return null;
    }

    const [owner, repository] = segments;
    const normalizedRepository = repository.replace(/\.git$/i, '');

    if (
      !/^[A-Za-z\d_.-]+$/.test(owner) ||
      !/^[A-Za-z\d_.-]+$/.test(normalizedRepository) ||
      owner === '.' ||
      owner === '..' ||
      normalizedRepository === '.' ||
      normalizedRepository === '..'
    ) {
      return null;
    }

    return `https://github.com/${owner}/${normalizedRepository}`;
  } catch {
    return null;
  }
}

function getSafeWorkflowPath(value?: JsonValue): string | null {
  if (
    typeof value !== 'string' ||
    !value.startsWith('.github/workflows/') ||
    !/^[A-Za-z\d_.@/-]+$/.test(value) ||
    value.split('/').some(segment => !segment || segment === '.' || segment === '..')
  ) {
    return null;
  }

  return value;
}

function getSafeWorkflowRef(value?: JsonValue): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const ref = value.replace(/^refs\/(?:heads|tags)\//, '');

  if (
    !ref ||
    !/^[A-Za-z\d_./-]+$/.test(ref) ||
    ref.split('/').some(segment => !segment || segment === '.' || segment === '..')
  ) {
    return null;
  }

  return ref;
}

function encodePath(path: string): string {
  return path
    .split('/')
    .map(segment => encodeURIComponent(segment))
    .join('/');
}

function getSourceCommit(
  value?: JsonValue
): { commit: string; repositoryUrl: string | null } | null {
  if (!Array.isArray(value)) {
    return null;
  }

  for (const dependency of value as JsonValue[]) {
    if (!isRecord(dependency) || !isRecord(dependency.digest)) {
      continue;
    }

    const commit = dependency.digest.gitCommit;

    if (typeof commit !== 'string' || !GITHUB_COMMIT_PATTERN.test(commit)) {
      continue;
    }

    const repositoryUrl = getGithubRepositoryFromGitUri(dependency.uri);
    return { commit, repositoryUrl };
  }

  return null;
}

function getGithubRepositoryFromGitUri(value?: JsonValue): string | null {
  if (typeof value !== 'string' || !value.startsWith('git+')) {
    return null;
  }

  const gitUrl = value.slice('git+'.length);
  const separator = gitUrl.lastIndexOf('@');
  const repositoryUrl = separator > 0 ? gitUrl.slice(0, separator) : gitUrl;

  return getGithubRepositoryUrl(repositoryUrl);
}

function getGithubActionsRunUrl(
  repositoryUrl: string | null,
  runDetails?: JsonValue
): string | null {
  if (!repositoryUrl || !isRecord(runDetails) || !isRecord(runDetails.metadata)) {
    return null;
  }

  const invocationId = runDetails.metadata.invocationId;

  if (typeof invocationId !== 'string') {
    return null;
  }

  try {
    const url = new URL(invocationId);
    const repositoryPath = new URL(repositoryUrl).pathname;
    const runPath = url.pathname.slice(repositoryPath.length);

    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'github.com' ||
      url.port ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !url.pathname.startsWith(`${repositoryPath}/`) ||
      !/^\/actions\/runs\/\d+(?:\/attempts\/\d+)?$/.test(runPath)
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

function getBuilderName(runDetails?: JsonValue): ProvenanceDetails['provider'] | null {
  if (!isRecord(runDetails) || !isRecord(runDetails.builder)) {
    return null;
  }

  return runDetails.builder.id === 'https://github.com/actions/runner' ||
    runDetails.builder.id === 'https://github.com/actions/runner/github-hosted'
    ? 'GitHub Actions'
    : null;
}

function getTransparencyLogUrl(bundle?: JsonValue): string | null {
  if (!isRecord(bundle) || !isRecord(bundle.verificationMaterial)) {
    return null;
  }

  const entries = bundle.verificationMaterial.tlogEntries;

  if (!Array.isArray(entries)) {
    return null;
  }

  for (const entry of entries as JsonValue[]) {
    if (!isRecord(entry)) {
      continue;
    }

    const logIndex = entry.logIndex;
    const isValidLogIndex =
      (typeof logIndex === 'number' && Number.isSafeInteger(logIndex) && logIndex >= 0) ||
      (typeof logIndex === 'string' && /^\d+$/.test(logIndex));

    if (isValidLogIndex) {
      return `https://search.sigstore.dev/?logIndex=${encodeURIComponent(String(logIndex))}`;
    }
  }

  return null;
}

function isRecord(value?: JsonValue): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
