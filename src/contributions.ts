export type Level = 0 | 1 | 2 | 3 | 4;

export interface Day {
  date: string;
  count: number;
  /** Intensity band as computed by GitHub for its own graph. */
  level: Level;
}

export interface Calendar {
  /** Display name shown in the header. */
  name: string;
  /** Contributions over the whole window. */
  total: number;
  /** Sunday-based weeks, oldest first; the first and last may be partial. */
  weeks: Day[][];
}

const API = 'https://api.github.com/graphql';

const LEVELS: Record<string, Level> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

// Without a date range GitHub returns the same rolling year as the profile graph.
const QUERY = `query ($login: String!) {
  user(login: $login) {
    name
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;

interface Response {
  data?: {
    user: {
      name: string | null;
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: number;
          weeks: { contributionDays: { date: string; contributionCount: number; contributionLevel: string }[] }[];
        };
      };
    } | null;
  };
  errors?: { message: string }[];
}

export function toLevel(name: string): Level {
  const level = LEVELS[name];
  if (level === undefined) throw new Error(`Unknown contribution level "${name}"`);
  return level;
}

/**
 * Refuses data that would redraw the graph emptier than it really is,
 * e.g. when the token can no longer see private contribution counts.
 */
export function assertSane(previous: Calendar | null, next: Calendar): void {
  if (next.weeks.length === 0) throw new Error('GitHub returned an empty calendar; refusing to redraw.');
  if (previous && next.total < previous.total / 2) {
    throw new Error(
      `Contribution total fell from ${previous.total} to ${next.total}; refusing to redraw. ` +
        'The token has probably lost sight of private contributions. ' +
        'If the drop is real, delete data/calendar.json and run again.',
    );
  }
}

/** Fetches the rolling one-year calendar shown on the GitHub profile. */
export async function fetchCalendar(login: string, token: string): Promise<Calendar> {
  const response = await fetch(API, {
    method: 'POST',
    headers: {
      authorization: `bearer ${token}`,
      'content-type': 'application/json',
      'user-agent': 'profile-readme',
    },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });
  if (!response.ok) throw new Error(`GitHub API responded ${response.status} ${response.statusText}`);

  const body = (await response.json()) as Response;
  if (body.errors?.length) throw new Error(`GitHub API error: ${body.errors.map((e) => e.message).join('; ')}`);
  const user = body.data?.user;
  if (!user) throw new Error(`GitHub user "${login}" not found`);

  const calendar = user.contributionsCollection.contributionCalendar;
  return {
    name: user.name ?? login,
    total: calendar.totalContributions,
    weeks: calendar.weeks.map((week) =>
      week.contributionDays.map((day) => ({
        date: day.date,
        count: day.contributionCount,
        level: toLevel(day.contributionLevel),
      })),
    ),
  };
}
