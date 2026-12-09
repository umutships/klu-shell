import { describe, expect, it } from 'vitest';
import { createTestShell } from '../test/helpers';

describe('phase 4 Linux commands', () => {
  it('rmdir removes empty directories and rejects non-empty ones', async () => {
    const { run, fs } = createTestShell();
    await run('mkdir /tmp/empty');
    expect((await run('rmdir /tmp/empty')).exitCode).toBe(0);
    await run('mkdir /tmp/full'); await run('touch /tmp/full/file');
    expect((await run('rmdir /tmp/full')).exitCode).toBe(1);
    expect(fs.exists('/tmp/full')).toBe(true);
  });

  it('tr translates and deletes characters from piped input', async () => {
    const { run } = createTestShell();
    expect((await run("echo abc | tr abc xyz")).out).toBe('xyz\n');
    expect((await run("echo banana | tr -d an")).out).toBe('b\n');
  });

  it('printf formats common conversions', async () => {
    const { run } = createTestShell();
    expect((await run("printf '%s:%d:%%\\n' hello 12")).out).toBe('hello:12:%\n');
    expect((await run("printf '%04d %x %.2f' 7 255 1.236")).out).toBe('0007 ff 1.24');
  });

  it('less prints file contents', async () => {
    const { run, fs } = createTestShell({ files: { '/tmp/readme': 'line one\nline two\n' } });
    expect((await run('less /tmp/readme')).out).toBe(fs.readFile('/tmp/readme'));
  });

  it('ls -R lists nested directories without repeating paths', async () => {
    const { run } = createTestShell({ files: { '/tmp/tree/a/one': '1', '/tmp/tree/a/b/two': '2' } });
    const result = await run('ls -R /tmp/tree');
    expect(result.out).toContain('one');
    expect(result.out).toContain('two');
    expect(result.out).toContain('/tmp/tree/a/b:');
  });

  it('ls -R reports permission failures and does not traverse protected subdirectories', async () => {
    const { run } = createTestShell({ files: { '/tmp/private-tree/locked/secret': 'hidden' } });
    await run('chmod 000 /tmp/private-tree/locked');
    const result = await run('ls -R /tmp/private-tree');
    expect(result.exitCode).toBe(2);
    expect(result.err).toContain('reddedildi');
    expect(result.out).not.toContain('secret');
  });

  it('supports ordered 2>&1 redirection and the virtual /dev/null device', async () => {
    const { run, fs } = createTestShell();
    const merged = await run('cat /tmp/not-here 2>&1');
    expect(merged.out).toContain('dosya');
    expect(merged.err).toBe('');
    await run('cat /tmp/not-here > /tmp/merged 2>&1');
    expect(fs.readFile('/tmp/merged')).toContain('dosya');
    const ordered = await run('cat /tmp/not-here 2>&1 > /tmp/later');
    expect(ordered.out).toContain('dosya');
    expect(fs.readFile('/tmp/later')).toBe('');
    await run('cat /tmp/not-here > /tmp/first 2>&1 > /tmp/second');
    expect(fs.readFile('/tmp/first')).toContain('dosya');
    expect(fs.readFile('/tmp/second')).toBe('');
    await run('echo hidden > /dev/null');
    expect(fs.exists('/dev/null')).toBe(false);
    expect((await run('cat < /dev/null')).out).toBe('');
  });
});
