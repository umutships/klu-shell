import { createElement, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TerminalView } from './TerminalView';
import { createTestShell } from '../core/test/helpers';

const state = vi.hoisted(() => ({ instances: [] as Array<{ dispose: ReturnType<typeof vi.fn>; writes: string[]; host: HTMLElement | null }> }));

vi.mock('@xterm/xterm', () => ({
  Terminal: class {
    cols = 80;
    options: { theme?: unknown };
    dispose = vi.fn(() => undefined);
    writes: string[] = [];
    host: HTMLElement | null = null;
    constructor(options: { theme?: unknown }) {
      this.options = options;
      state.instances.push(this);
    }
    loadAddon() {}
    open(host: HTMLElement) { this.host = host; }
    focus() {}
    write(data: string) { this.writes.push(data); }
    onData() { return { dispose: vi.fn() }; }
  },
}));

vi.mock('@xterm/addon-fit', () => ({
  FitAddon: class {
    fit() {}
  },
}));

vi.mock('@xterm/xterm/css/xterm.css', () => ({}));

describe('TerminalView lazy xterm lifecycle', () => {
  let root: Root;
  let host: HTMLDivElement;
  const waitForTerminal = async (count: number) => {
    for (let attempt = 0; attempt < 50 && state.instances.length < count; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  };

  beforeEach(() => {
    state.instances.length = 0;
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: false }) });
    class TestResizeObserver {
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', TestResizeObserver);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  });

  it('loads on mount and disposes each terminal when closed and reopened', async () => {
    const { shell } = createTestShell();
    act(() => {
      flushSync(() => root.render(createElement(TerminalView, { shell })));
      expect(host.querySelector('.terminal-loading')?.textContent).toBe('Loading terminal…');
    });
    await act(async () => waitForTerminal(1));
    if (!state.instances.length) throw new Error(host.textContent ?? 'No terminal instance created');
    expect(state.instances).toHaveLength(1);
    expect(host.querySelector('.terminal-loading')).toBeNull();
    expect(host.textContent).not.toContain('Loading terminal');
    expect(state.instances[0].writes.join('')).toContain('kullanici@klu');

    await act(async () => root.render(null));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(state.instances[0].dispose).toHaveBeenCalledOnce();

    act(() => {
      flushSync(() => root.render(createElement(TerminalView, { shell })));
      expect(host.querySelector('.terminal-loading')?.textContent).toBe('Loading terminal…');
    });
    await act(async () => waitForTerminal(2));
    expect(state.instances).toHaveLength(2);
    expect(host.querySelector('.terminal-loading')).toBeNull();
    expect(host.textContent).not.toContain('Loading terminal');
  });

  it('removes the React loading overlay after xterm renders the shell prompt', async () => {
    const { shell } = createTestShell();
    act(() => {
      flushSync(() => root.render(createElement(TerminalView, { shell })));
      expect(host.querySelector('.terminal-loading')?.textContent).toBe('Loading terminal…');
    });

    await act(async () => waitForTerminal(1));
    expect(host.querySelector('.terminal-loading')).toBeNull();
    expect(host.textContent).not.toContain('Loading terminal');
    expect(state.instances[0].writes.join('')).toContain('kullanici@klu');
  });
});
