import { useEffect, useMemo, useState } from 'react';
import { GitRepo } from '../core/git/GitRepo';
import { layoutGitGraph, type GitGraphLayout } from '../core/git/graph';
import type { VirtualFS } from '../core/fs/VirtualFS';
import { useI18n } from '../i18n/I18nProvider';

interface GitGraphProps { fs: VirtualFS; cwd: string; }

export function GitGraph({ fs, cwd }: GitGraphProps) {
  const { t } = useI18n();
  const [version, setVersion] = useState(0);
  useEffect(() => fs.subscribe(() => setVersion((v) => v + 1)), [fs]);
  const layout: GitGraphLayout = useMemo(() => layoutGitGraph(GitRepo.find(fs, cwd)), [fs, cwd, version]);
  if (layout.status !== 'ready') return <div className="git-graph-empty" role="status">{t(layout.status === 'no-repo' ? 'gitGraph.noRepo' : 'gitGraph.empty')}</div>;

  const laneGap = 72;
  const rowGap = 82;
  const left = 52;
  const top = 42;
  const width = Math.max(320, left * 2 + Math.max(...layout.nodes.map((n) => n.lane), 0) * laneGap);
  const height = top * 2 + (layout.nodes.length - 1) * rowGap;
  const point = (lane: number, row: number) => ({ x: left + lane * laneGap, y: top + row * rowGap });
  return <div className="git-graph-container">
    {layout.hasMergeConflict && <div className="git-graph-conflict" role="status">⚠ {t('gitGraph.conflict')}</div>}
    <div className="git-graph-scroll">
      <svg className="git-graph-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={t('gitGraph.aria')}>
        {layout.edges.map((edge) => {
          const from = point(edge.fromLane, edge.fromRow), to = point(edge.toLane, edge.toRow);
          const curve = `M ${from.x} ${from.y} C ${from.x} ${from.y + rowGap / 2}, ${to.x} ${to.y - rowGap / 2}, ${to.x} ${to.y}`;
          return <path key={`${edge.parent}-${edge.child}`} d={curve} className="git-graph-edge" />;
        })}
        {layout.nodes.map((node) => {
          const { x, y } = point(node.lane, node.row);
          return <g key={node.hash} className={node.isHead ? 'git-graph-node is-head' : 'git-graph-node'}>
            <title>{`${node.message} (${node.hash})`}</title>
            <circle cx={x} cy={y} r="8" />
            <text x={x + 16} y={y - 3} className="git-graph-hash">{node.shortHash}</text>
            <text x={x + 16} y={y + 14} className="git-graph-message">{node.message.length > 30 ? `${node.message.slice(0, 27)}…` : node.message}</text>
            {node.branches.map((branch, i) => <g key={branch} transform={`translate(${x + 16 + i * 10}, ${y - 28})`}>
              <rect x="0" y="-12" width={Math.max(44, branch.length * 7 + 14)} height="19" rx="8" className="git-graph-branch-badge" />
              <text x="7" y="2" className="git-graph-branch-label">{branch}</text>
            </g>)}
            {node.isHead && <text x={x - 7} y={y + 4} className="git-graph-head">HEAD</text>}
          </g>;
        })}
      </svg>
    </div>
  </div>;
}
