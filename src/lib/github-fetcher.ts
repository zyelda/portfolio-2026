import { Octokit } from "octokit";

const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });

export type Repo = {
  id: number;
  name: string;
  url: string;
  site: string | null;
  language: string | null;
  updated: string;
};

export async function getGithubRepos(): Promise<Repo[]> {
  try {
    const { data } = await octokit.rest.repos.listForUser({
      username: "zyelda",
      sort: "updated",
      per_page: 6,
      type: "owner",
    });

    return data.map((repo) => ({
      id: repo.id,
      name: repo.name,
      url: repo.html_url,
      site: repo.homepage || null,
      language: repo.language ?? null,
      updated: repo.pushed_at
        ? new Date(repo.pushed_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
        : "tidak tercatat",
    }));
  } catch (error) {
    console.error("GitHub Fetch Error:", error);
    return [];
  }
}
