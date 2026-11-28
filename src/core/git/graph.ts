import type { GitRepo } from './GitRepo';

export type GitGraphStatus = 'no-repo' | 'empty' | 'ready';

export interface GitGraphNode {
  hash: string;
  shortHash: string;
  message: string;
  parents: string[];
  lane: number;
  row: number;
  branches: string[];
  isHead: boolean;
}

export interface GitGraphEdge {
  parent: string;
  child: string;
  fromLane: number;
  toLane: number;
  fromRow: number;
  toRow: number;
}

export interface GitGraphLayout {
  status: GitGraphStatus;
  nodes: GitGraphNode[];
  edges: GitGraphEdge[];
  hasMergeConflict: boolean;
  currentBranch: string | null;
}

/** Compute a stable, oldest-first DAG layout without depending on any UI framework. */
export function layoutGitGraph(repo: GitRepo | null): GitGraphLayout {
  if (!repo) return { status: 'no-repo', nodes: [], edges: [], hasMergeConflict: false, currentBranch: null };
  const commits = repo.getCommits();
  if (!commits.length) return { status: 'empty', nodes: [], edges: [], hasMergeConflict: !!repo.getMergeState(), currentBranch: repo.getCurrentBranch() };

  const ordered = [...commits].sort((a, b) => a.timestamp - b.timestamp || a.hash.localeCompare(b.hash));
  const lanes = new Map<string, number>();
  let nextLane = 0;
  const commitsByHash = new Map(commits.map((commit) => [commit.hash, commit]));
  const branchesAt = new Map<string, string[]>();
  const branches = repo.listBranches().sort((a, b) => Number(b.current) - Number(a.current) || a.name.localeCompare(b.name));
  for (const branch of branches) {
    const labels = branchesAt.get(branch.hash) ?? [];
    labels.push(branch.name);
    branchesAt.set(branch.hash, labels);
    const lane = nextLane++;
    let cursor: string | null = branch.hash;
    while (cursor && !lanes.has(cursor)) {
      lanes.set(cursor, lane);
      cursor = commitsByHash.get(cursor)?.parent ?? null;
    }
  }
  const nodes: GitGraphNode[] = ordered.map((commit, row) => {
    const knownLane = lanes.get(commit.hash);
    const lane = knownLane ?? nextLane++;
    lanes.set(commit.hash, lane);
    for (const parent of [commit.parent, commit.mergeParent]) {
      if (parent && !lanes.has(parent)) lanes.set(parent, lane);
    }
    return {
      hash: commit.hash,
      shortHash: commit.shortHash,
      message: commit.message,
      parents: [commit.parent, commit.mergeParent].filter((p): p is string => !!p),
      lane,
      row,
      branches: branchesAt.get(commit.hash) ?? [],
      isHead: commit.hash === repo.getHeadCommitHash(),
    };
  });
  const byHash = new Map(nodes.map((node) => [node.hash, node]));
  const edges = nodes.flatMap((child) => child.parents.flatMap((parent) => {
    const parentNode = byHash.get(parent);
    return parentNode ? [{ parent, child: child.hash, fromLane: parentNode.lane, toLane: child.lane, fromRow: parentNode.row, toRow: child.row }] : [];
  }));
  return { status: 'ready', nodes, edges, hasMergeConflict: !!repo.getMergeState(), currentBranch: repo.getCurrentBranch() };
}
