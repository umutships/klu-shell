import { describe, expect, it } from 'vitest';
import { createDefaultFS } from '../fs/defaultTree';
import { GitRepo } from './GitRepo';
import { layoutGitGraph } from './graph';
import type { GitCommit } from './types';

function fixture() {
  const fs = createDefaultFS();
  const { repo } = GitRepo.init(fs, '/home/kullanici/repo');
  const add = (id: string, parent: string | null, timestamp: number, mergeParent: string | null = null): GitCommit => ({
    hash: id.repeat(40).slice(0, 40), shortHash: id.repeat(7).slice(0, 7), parent: parent ? parent.repeat(40).slice(0, 40) : null,
    mergeParent: mergeParent ? mergeParent.repeat(40).slice(0, 40) : null, tree: {}, message: `commit ${id}`, author: 'test', timestamp,
  });
  return { fs, repo, add };
}

describe('Git graph layout', () => {
  it('distinguishes no repository and an empty repository', () => {
    const { fs, repo } = fixture();
    expect(layoutGitGraph(null).status).toBe('no-repo');
    expect(layoutGitGraph(repo).status).toBe('empty');
    expect(GitRepo.find(fs, '/home/kullanici/repo')?.repoRoot).toBe(repo.repoRoot);
  });

  it('lays linear history oldest first and marks HEAD and branch labels', () => {
    const { repo, add } = fixture();
    const a = add('a', null, 1), b = add('b', 'a', 2);
    repo.saveCommits([b, a]); repo.setBranchHead('main', b.hash);
    const graph = layoutGitGraph(repo);
    expect(graph.status).toBe('ready');
    expect(graph.nodes.map((n) => n.shortHash)).toEqual([a.shortHash, b.shortHash]);
    expect(graph.nodes[1].isHead).toBe(true);
    expect(graph.nodes[1].branches).toContain('main');
    expect(graph.edges).toHaveLength(1);
  });

  it('represents divergent branches, fast-forward tips, and two-parent merges', () => {
    const { repo, add } = fixture();
    const a = add('a', null, 1), b = add('b', 'a', 2), c = add('c', 'a', 3), m = add('d', 'b', 4, 'c');
    repo.saveCommits([a, b, c, m]); repo.setBranchHead('main', m.hash); repo.setBranchHead('feature', c.hash);
    const graph = layoutGitGraph(repo);
    expect(graph.nodes.find((n) => n.hash === m.hash)?.parents).toEqual([b.hash, c.hash]);
    expect(graph.edges.filter((e) => e.child === m.hash)).toHaveLength(2);
    expect(graph.nodes.find((n) => n.hash === c.hash)?.branches).toContain('feature');
  });

  it('tracks the active branch and an in-progress merge conflict', () => {
    const { repo, add } = fixture();
    const a = add('a', null, 1); repo.saveCommits([a]);
    repo.setBranchHead('main', a.hash); repo.setBranchHead('feature', a.hash); repo.setHeadRef('feature');
    repo.fs.writeFile(`${repo.gitDir}/MERGE_STATE.json`, JSON.stringify({ mergeHead: a.hash, branch: 'main', message: 'merge', conflicts: [{ path: 'x', kind: 'both modified' }] }));
    const graph = layoutGitGraph(repo);
    expect(graph.currentBranch).toBe('feature');
    expect(graph.hasMergeConflict).toBe(true);
    expect(graph.nodes[0].isHead).toBe(true);
  });
});
