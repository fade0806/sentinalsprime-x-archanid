export type Init = {
  urlRoot?: string;
  csrfNonce?: string;
  userMode?: string;
  userId?: number;
};

export type Challenge = {
  id: number;
  name: string;
  value: number;
  category: string;
  solves: number;
  solved_by_me: boolean;
  tags?: { value: string }[];
};

export type ChallengeDetail = Challenge & {
  description?: string;
  connection_info?: string;
  files?: string[];
  max_attempts?: number;
  attempts?: number;
  type?: string;
};

export type Standing = {
  pos: number;
  account_id: number;
  name: string;
  score: number;
  account_url?: string;
};

export type Series = { name: string; points: { t: string; score: number }[] };

declare global {
  interface Window {
    init?: Init;
  }
}

function root() {
  return window.init?.urlRoot || "";
}

export async function ctfd<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  headers.set("CSRF-Token", window.init?.csrfNonce || "");
  if (options.body) headers.set("Content-Type", "application/json");
  const response = await fetch(root() + path, { credentials: "same-origin", ...options, headers });
  const json = await response.json();
  if (!response.ok || json.success === false) {
    const message = json.errors ? Object.values(json.errors).flat().join(" ") : json.message;
    throw new Error(message || "CTFd request failed");
  }
  return json.data as T;
}

export function getChallenges() {
  return ctfd<Challenge[]>("/api/v1/challenges");
}

export function getChallenge(id: number) {
  return ctfd<ChallengeDetail>(`/api/v1/challenges/${id}`);
}

export function attemptChallenge(id: number, submission: string) {
  return ctfd<{ status: string; message: string }>("/api/v1/challenges/attempt", {
    method: "POST",
    body: JSON.stringify({ challenge_id: id, submission }),
  });
}

export function getScoreboard() {
  return ctfd<Standing[]>("/api/v1/scoreboard");
}

export async function getSeries(): Promise<Series[]> {
  const data = await ctfd<Record<string, { name?: string; solves?: [string, number][] }>>("/api/v1/scoreboard/top/10");
  return Object.values(data || {}).map((team) => ({
    name: team.name || "Team",
    points: (team.solves || []).map(([t, score]) => ({ t, score })),
  }));
}
