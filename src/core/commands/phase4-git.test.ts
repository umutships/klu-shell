import { describe, expect, it } from 'vitest';
import { createTestShell } from '../test/helpers';

describe('phase 4 Git checkout and commit', () => {
  it('checks out existing branches and creates a new branch with -b', async () => {
    const { run } = createTestShell();
    await run('mkdir /tmp/repo'); await run('cd /tmp/repo'); await run('git init');
    await run('echo base > tracked'); await run('git add .'); await run('git commit -m base');
    expect((await run('git checkout -b topic')).exitCode).toBe(0);
    expect((await run('git branch')).out).toContain('* topic');
    await run('git checkout main');
    expect((await run('git branch')).out).toContain('* main');
  });

  it('refuses checkout when it would overwrite a local change', async () => {
    const { run } = createTestShell();
    await run('mkdir /tmp/switchrepo'); await run('cd /tmp/switchrepo'); await run('git init');
    await run('echo base > f'); await run('git add .'); await run('git commit -m base');
    await run('git checkout -b topic'); await run('echo topic > f'); await run('git add f'); await run('git commit -m topic');
    await run('git checkout main'); await run('echo local > f');
    expect((await run('git checkout topic')).exitCode).not.toBe(0);
    expect((await run('cat f')).out).toBe('local\n');
  });

  it('checks file permissions before changing branches and leaves HEAD intact', async () => {
    const { run } = createTestShell();
    await run('mkdir /tmp/permcheckout'); await run('cd /tmp/permcheckout'); await run('git init');
    await run('echo base > f'); await run('git add .'); await run('git commit -m base');
    await run('git checkout -b topic'); await run('echo topic > f'); await run('git add f'); await run('git commit -m topic');
    await run('git checkout main'); await run('chmod 444 f');
    expect((await run('git checkout topic')).exitCode).not.toBe(0);
    expect((await run('git branch')).out).toContain('* main');
    expect((await run('cat f')).out).toBe('base\n');
  });

  it('commit -a stages tracked updates but leaves untracked files out', async () => {
    const { run } = createTestShell();
    await run('mkdir /tmp/repo'); await run('cd /tmp/repo'); await run('git init');
    await run('echo original > tracked'); await run('git add .'); await run('git commit -m base');
    await run('echo changed > tracked'); await run('echo new > untracked');
    expect((await run('git commit -am update')).exitCode).toBe(0);
    const status = await run('git status');
    expect(status.out).toContain('untracked');
    expect((await run('git log --oneline')).out).toContain('update');
  });

  it('stash saves tracked work and pop restores it after successful apply', async () => {
    const { run } = createTestShell();
    await run('mkdir /tmp/stashrepo'); await run('cd /tmp/stashrepo'); await run('git init');
    await run('echo base > tracked'); await run('git add .'); await run('git commit -m base');
    await run('echo changed > tracked'); await run('git stash push -m draft');
    expect((await run('cat tracked')).out).toBe('base\n');
    expect((await run('git stash list')).out).toContain('draft');
    expect((await run('git stash pop')).exitCode).toBe(0);
    expect((await run('cat tracked')).out).toBe('changed\n');
    expect((await run('git stash list')).out).toBe('');
  });

  it('stash pop preserves its record when applying would overwrite local changes', async () => {
    const { run } = createTestShell();
    await run('mkdir /tmp/stashconflict'); await run('cd /tmp/stashconflict'); await run('git init');
    await run('echo base > f'); await run('git add .'); await run('git commit -m base');
    await run('echo saved > f'); await run('git stash');
    await run('echo local > f');
    expect((await run('git stash pop')).exitCode).toBe(1);
    expect((await run('git stash list')).out).toContain('stash@{0}');
    expect((await run('cat f')).out).toBe('local\n');
  });

  it('reset soft keeps index, mixed resets index, hard resets working files', async () => {
    const { run } = createTestShell();
    await run('mkdir /tmp/resetrepo'); await run('cd /tmp/resetrepo'); await run('git init');
    await run('echo one > f'); await run('git add .'); await run('git commit -m one');
    const hash = (await run('git log --oneline')).out.split(' ')[0];
    await run('echo two > f'); await run('git add f'); await run('git commit -m two');
    await run(`git reset --soft ${hash}`);
    expect((await run('git status')).out).toContain('modified');
    await run(`git reset --mixed ${hash}`);
    expect((await run('git status')).out).toContain('modified');
    await run('git reset --hard HEAD');
    expect((await run('cat f')).out).toBe('one\n');
  });

  it('revert creates a new commit while preserving the old commit', async () => {
    const { run } = createTestShell();
    await run('mkdir /tmp/reverrepo'); await run('cd /tmp/reverrepo'); await run('git init');
    await run('echo one > f'); await run('git add .'); await run('git commit -m one');
    await run('echo two > f'); await run('git add .'); await run('git commit -m two');
    const hash = (await run('git log --oneline')).out.split(' ')[0];
    expect((await run(`git revert ${hash}`)).exitCode).toBe(0);
    expect((await run('cat f')).out).toBe('one\n');
    expect((await run('git log --oneline')).out).toContain('Revert');
    expect((await run('git log --oneline')).out).toContain('two');
  });

  it('rejects a revert that conflicts with a later change', async () => {
    const { run } = createTestShell();
    await run('mkdir /tmp/reverconflict'); await run('cd /tmp/reverconflict'); await run('git init');
    await run('echo one > f'); await run('git add .'); await run('git commit -m one');
    await run('echo two > f'); await run('git add .'); await run('git commit -m two');
    const target = (await run('git log --oneline')).out.split(' ')[0];
    await run('echo three > f'); await run('git add .'); await run('git commit -m three');
    expect((await run(`git revert ${target}`)).exitCode).toBe(1);
    expect((await run('cat f')).out).toBe('three\n');
  });
});
