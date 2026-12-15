import { type NextApiRequest, type NextApiResponse } from 'next';

import { DEFAULT_RESPONSE_CACHE_HEADER, NEXT_1H_CACHE_HEADER } from '~/util/Constants';
import { parseQueryParams } from '~/util/queryParams';

const ACTIVITY_QUERY_BATCH_SIZE = 30;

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
        `day${index}: history(first: 1, path: $path, since: "${date}T00:00:00Z", until: "${date}T23:59:59Z") {
          totalCount
        }`
    )
    .join('\n');

  return `
    query RepositoryCommitActivity($owner: String!, $name: String!, $path: String) {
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
  const { owner, name, path } = parseQueryParams(req.query);
  const cleanOwner = owner?.toLowerCase();
  const cleanName = name?.toLowerCase();
  const cleanPath = path && path !== '.' ? path : null;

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
  const dateBatches: string[][] = [];
  for (let index = 0; index < dates.length; index += ACTIVITY_QUERY_BATCH_SIZE) {
    dateBatches.push(dates.slice(index, index + ACTIVITY_QUERY_BATCH_SIZE));
  }

  const results = await Promise.all(
    dateBatches.map(batchDates =>
      fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        },
        body: JSON.stringify({
          query: createCommitActivityQuery(batchDates),
          variables: { owner: cleanOwner, name: cleanName, path: cleanPath },
        }),
        ...NEXT_1H_CACHE_HEADER,
      })
    )
  );

  const days: { date: string; count: number }[] = [];
  for (const [batchIndex, result] of results.entries()) {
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
    days.push(
      ...dateBatches[batchIndex].map((date, index) => ({
        date,
        count: target?.[`day${index}`]?.totalCount ?? 0,
      }))
    );
  }

  const total = days.reduce((sum, day) => sum + day.count, 0);

  res.status(200).json({ days, total });
}
