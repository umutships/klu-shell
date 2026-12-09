import type { CommandDefinition } from '../shell/types';

export const printf: CommandDefinition = {
  name: 'printf', summary: 'Biçimlendirilmiş metin yazar.', usage: 'printf FORMAT [ARGÜMAN]...', completion: 'none',
  manPage: `AD\n    printf - biçimlendirilmiş metin yazar\n\nKULLANIM\n    printf FORMAT [ARGÜMAN]...\n\nAÇIKLAMA\n    %s, %d, %i, %f, %b ve %% biçim belirteçlerini destekler.\n`,
  run(args, ctx) {
    if (!args.length) { ctx.stderr('printf: missing operand\n'); return 1; }
    const [format, ...values] = args;
    let index = 0;
    const decode = (s: string) => s.replace(/\\([\\abfnrtv])/g, (_, c: string) => ({ '\\': '\\', a: '\x07', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v' }[c] ?? c));
    const out = format.replace(/\\([\\abfnrtv])/g, (_, c: string) => decode(`\\${c}`)).replace(/%%|%([sdiouxXcfFeEgG]|b)/g, (token, spec: string | undefined) => {
      if (token === '%%') return '%';
      const value = values[index++] ?? '';
      if (spec === 'b') return decode(value);
      if (spec === 's' || !spec) return value;
      const number = Number(value || 0);
      if (!Number.isFinite(number)) return '0';
      if ('diouxXc'.includes(spec)) return spec === 'c' ? String.fromCodePoint(Math.trunc(number)) : String(Math.trunc(number));
      return String(number);
    });
    ctx.stdout(out);
    return 0;
  },
};
