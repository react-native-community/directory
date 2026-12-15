import { type NextApiRequest, type NextApiResponse } from 'next';

import { DEFAULT_RESPONSE_CACHE_HEADER, NEXT_1H_CACHE_HEADER } from '~/util/Constants';
import { parseQueryParams } from '~/util/queryParams';

type GitHubCommitActivityResponse = {
  data?: {
    repository?: {
      defaultBranchRef?: {
        target?: Record<string, { totalCount: number }> | null;
      } | null;
    } | null;
  };
  errors?: { message: string }[];
};

function getActivityDates() {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 364);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());

  const dates: string[] = [];
  for (const date = new Date(start); date <= today; date.setUTCDate(date.getUTCDate() + 1)) {
    dates.push(date.toISOString().slice(0, 10));
  }

  return dates;
}

function createCommitActivityQuery(dates: string[]) {
  const dailyHistoryFields = dates
    .map(
      (date, index) =>
        `day${index}: history(first: 1, since: "${date}T00:00:00Z", until: "${date}T23:59:59Z") {
          totalCount
        }`
    )
    .join('\n');

  return `
    query RepositoryCommitActivity($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        defaultBranchRef {
          target {
            ... on Commit {
              ${dailyHistoryFields}
            }
          }
        }
      }
    }
  `;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { owner, name } = parseQueryParams(req.query);
  const cleanOwner = owner?.toLowerCase();
  const cleanName = name?.toLowerCase();

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', DEFAULT_RESPONSE_CACHE_HEADER);

  if (
    !cleanOwner ||
    !cleanName ||
    !/^[a-z0-9_.-]+$/.test(cleanOwner) ||
    !/^[a-z0-9_.-]+$/.test(cleanName)
  ) {
    res.status(400).json({
      error: 'You need to specify a valid repository owner and name via query params.',
    });
    return;
  }

  if (!process.env.GITHUB_TOKEN) {
    res.status(503).json({ error: 'GitHub API access is not configured.' });
    return;
  }

  const dates = getActivityDates();
  const result = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    },
    body: JSON.stringify({
      query: createCommitActivityQuery(dates),
      variables: { owner: cleanOwner, name: cleanName },
    }),
    ...NEXT_1H_CACHE_HEADER,
  });

  if (!result.ok) {
    res.status(result.status).json({ error: 'Unable to fetch GitHub commit activity.' });
    return;
  }

  const resultJson: GitHubCommitActivityResponse = await result.json();
  if (resultJson.errors?.length) {
    res.status(502).json({ error: 'Unable to fetch GitHub commit activity.' });
    return;
  }

  const repository = resultJson.data?.repository;
  if (!repository) {
    res.status(404).json({ error: 'GitHub repository not found.' });
    return;
  }

  const target = repository.defaultBranchRef?.target;
  const days = dates.map((date, index) => ({
    date,
    count: target?.[`day${index}`]?.totalCount ?? 0,
  }));
  const total = days.reduce((sum, day) => sum + day.count, 0);

  res.status(200).json({ days, total });
}
