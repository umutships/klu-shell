import type { CommandDefinition } from '../shell/types';

export const tr: CommandDefinition = {
  name: 'tr', summary: 'Karakterleri dönüştürür veya siler.', usage: 'tr [-d] SET1 [SET2]', completion: 'none',
  manPage: `AD\n    tr - karakterleri dönüştürür veya siler\n\nKULLANIM\n    tr [-d] SET1 [SET2]\n\nAÇIKLAMA\n    Standart girdideki karakterleri dönüştürür. -d SET1 karakterlerini siler.\n`,
  run(args, ctx) {
    let del = false;
    if (args[0] === '-d') { del = true; args = args.slice(1); }
    if ((!del && args.length !== 2) || (del && args.length !== 1)) {
      ctx.stderr(`tr: ${args.length ? 'missing operand' : 'missing operand'}\nTry 'tr --help' for more information.\n`); return 1;
    }
    const expand = (set: string) => set.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\\/g, '\\');
    const from = Array.from(expand(args[0]));
    const input = ctx.stdin ?? '';
    if (del) {
      const chars = new Set(from); ctx.stdout(Array.from(input).filter((c) => !chars.has(c)).join(''));
    } else {
      const to = Array.from(expand(args[1]));
      if (from.length !== to.length) { ctx.stderr('tr: SET1 and SET2 must have the same number of characters\n'); return 1; }
      const map = new Map(from.map((c, i) => [c, to[i]])); ctx.stdout(Array.from(input, (c) => map.get(c) ?? c).join(''));
    }
    return 0;
  },
};
