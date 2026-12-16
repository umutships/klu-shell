import type { Terminal, ITheme } from '@xterm/xterm';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { Shell } from '../core/shell/Shell';
import type { CommandRecord } from '../core/shell/types';
import { LineEditor } from './LineEditor';

export interface TerminalHandle {
  /** Type text into the input line (does not execute). */
  insert(text: string): void;
  /** Replace the whole input line with new text. */
  setLine(text: string): void;
  /** Send raw key data, e.g. '\t' or '\x1b[A' (mobile key bar). */
  sendKey(data: string): void;
  focus(): void;
  refreshPrompt(): void;
  printAbove(text: string): void;
  resetScreen(banner?: string): void;
}

interface Props {
  shell: Shell;
  onExecuted?: (record: CommandRecord) => string | void;
  terminalTheme?: ITheme;
}

const THEME = {
  background: '#0b0f17',
  foreground: '#d6deeb',
  cursor: '#7ee787',
  cursorAccent: '#0b0f17',
  selectionBackground: '#264f78',
  black: '#1b2130',
  red: '#ff7b72',
  green: '#7ee787',
  yellow: '#e3b341',
  blue: '#79c0ff',
  magenta: '#d2a8ff',
  cyan: '#56d4dd',
  white: '#d6deeb',
  brightBlack: '#6e7681',
  brightRed: '#ffa198',
  brightGreen: '#aff5b4',
  brightYellow: '#f8e3a1',
  brightBlue: '#a5d6ff',
  brightMagenta: '#e2c5ff',
  brightCyan: '#b3f0ff',
  brightWhite: '#ffffff',
};

export const TerminalView = forwardRef<TerminalHandle, Props>(function TerminalView(
  { shell, onExecuted, terminalTheme },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const editorRef = useRef<LineEditor | null>(null);
  // Calls made while xterm is still loading; replayed once the editor exists.
  const pendingRef = useRef<{ banner?: string; line?: string }>({});
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const onExecutedRef = useRef(onExecuted);
  onExecutedRef.current = onExecuted;

  useEffect(() => {
    const container = containerRef.current!;
    // A dedicated element per mount, so a deferred dispose can't touch a newer terminal.
    const host = document.createElement('div');
    host.style.height = '100%';
    container.appendChild(host);
    let disposed = false;
    let term: Terminal | null = null;
    let sub: { dispose(): void } | null = null;
    let observer: ResizeObserver | null = null;
    setReady(false);
    setLoadError(false);
    const initialize = async () => {
      const [{ Terminal }, { FitAddon }] = await Promise.all([
        import('@xterm/xterm'),
        import('@xterm/addon-fit'),
        import('@xterm/xterm/css/xterm.css'),
      ]);
      if (disposed) return;
      const small = window.matchMedia('(max-width: 600px)').matches;
      const instance = new Terminal({
        convertEol: true,
        cursorBlink: true,
        fontFamily: '"JetBrains Mono", "Fira Code", "Cascadia Code", Menlo, Consolas, monospace',
        fontSize: small ? 13 : 14,
        lineHeight: 1.25,
        scrollback: 2000,
        theme: terminalTheme ?? THEME,
        allowProposedApi: false,
      });
      const fit = new FitAddon();
      instance.loadAddon(fit);
      instance.open(host);
      const safeFit = () => {
        if (container.offsetWidth > 0 && container.offsetHeight > 0) {
          try {
            fit.fit();
          } catch {
            /* container not measurable yet */
          }
        }
      };
      safeFit();

      const lineEditor = new LineEditor(instance, shell, { onExecuted: (r) => onExecutedRef.current?.(r) });
      lineEditor.start();
      const subscription = instance.onData((d) => lineEditor.handleData(d));

      const resizeObserver = new ResizeObserver(() => safeFit());
      resizeObserver.observe(container);

      term = instance;
      sub = subscription;
      observer = resizeObserver;
      termRef.current = instance;
      editorRef.current = lineEditor;
      const { banner, line } = pendingRef.current;
      pendingRef.current = {};
      if (banner !== undefined) lineEditor.resetScreen(banner);
      if (line !== undefined) lineEditor.setValue(line);
      instance.focus();
      setReady(true);
    };
    void initialize().catch(() => {
      if (!disposed) setLoadError(true);
    });

    return () => {
      disposed = true;
      observer?.disconnect();
      sub?.dispose();
      host.remove();
      termRef.current = null;
      editorRef.current = null;
      // xterm schedules an internal Viewport timer during open(); disposing
      // synchronously (e.g. StrictMode's mount/unmount/mount) makes it crash.
      if (term) setTimeout(() => term?.dispose(), 0);
    };
  }, [shell]);

  // Dynamically update terminal theme on change without resetting or clearing text
  useEffect(() => {
    if (termRef.current && terminalTheme) {
      termRef.current.options.theme = terminalTheme;
    }
  }, [terminalTheme]);

  useImperativeHandle(ref, () => ({
    insert: (text) => {
      editorRef.current?.insert(text);
      termRef.current?.focus();
    },
    setLine: (text) => {
      if (editorRef.current) editorRef.current.setValue(text);
      else pendingRef.current.line = text;
      termRef.current?.focus();
    },
    sendKey: (data) => {
      editorRef.current?.handleData(data);
      termRef.current?.focus();
    },
    focus: () => termRef.current?.focus(),
    refreshPrompt: () => editorRef.current?.render(),
    printAbove: (text) => editorRef.current?.printAbove(text),
    resetScreen: (banner) => {
      if (editorRef.current) editorRef.current.resetScreen(banner);
      else pendingRef.current = { banner };
    },
  }));

  return (
    <div className="terminal-view">
      <div className="terminal-host" ref={containerRef} onClick={() => termRef.current?.focus()} />
      {!ready && (
        <div className="terminal-loading" role={loadError ? 'alert' : 'status'} aria-live="polite">
          {loadError ? 'Terminal could not be loaded.' : 'Loading terminal…'}
        </div>
      )}
    </div>
  );
});
