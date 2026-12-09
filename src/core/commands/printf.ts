import type { CommandDefinition } from '../shell/types';

export const printf: CommandDefinition = {
  name: 'printf', summary: 'Biçimlendirilmiş metin yazar.', usage: 'printf FORMAT [ARGÜMAN]...', completion: 'none',
  manPage: `AD\n    printf - biçimlendirilmiş metin yazar\n\nKULLANIM\n    printf FORMAT [ARGÜMAN]...\n\nAÇIKLAMA\n    %s, %d, %i, %f, %b ve %% biçim belirteçlerini destekler.\n`,
  run(args, ctx) {
    if (!args.length) { ctx.stderr('printf: missing operand\n'); return 1; }
    const [format, ...values] = args;
    let index = 0;
    const decode = (s: string) => s.replace(/\\([\\abfnrtv])/g, (_, c: string) => ({ '\\': '\\', a: '\x07', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v' }[c] ?? c));
    const out = format.replace(/\\([\\abfnrtv])/g, (_, c: string) => decode(`\\${c}`)).replace(/%([-+ #0]*)(\d+)?(?:\.(\d+))?([%sdiouxXcfFeEgGb])/g, (_match, flags: string, widthText: string | undefined, precisionText: string | undefined, spec: string) => {
      if (spec === '%') return '%';
      const value = values[index++] ?? '';
      const width = Number(widthText ?? 0);
      const precision = precisionText === undefined ? undefined : Number(precisionText);
      if (spec === 'b') return decode(value);
      if (spec === 's') {
        const string = precision === undefined ? value : Array.from(value).slice(0, precision).join('');
        return flags.includes('-') ? string.padEnd(width) : string.padStart(width);
      }
      if (spec === 'c' && !value.match(/^[+-]?\d+$/)) return value[0] ?? '';
      const number = Number(value || 0);
      if (!Number.isFinite(number)) return '0';
      if (spec === 'c') return String.fromCodePoint(Math.trunc(number));
      let rendered: string;
      if ('diuoxX'.includes(spec)) {
        const integer = Math.trunc(number);
        const unsigned = spec === 'u' ? integer >>> 0 : integer;
        rendered = spec === 'o' ? Math.abs(unsigned).toString(8) : spec === 'x' || spec === 'X' ? Math.abs(unsigned).toString(16) : String(unsigned);
        if (spec === 'X') rendered = rendered.toUpperCase();
        if (flags.includes('#') && unsigned !== 0) rendered = `${spec === 'o' ? '0' : spec === 'X' ? '0X' : '0x'}${rendered}`;
      } else {
        const digits = precision ?? 6;
        if (spec.toLowerCase() === 'f') rendered = number.toFixed(Math.min(digits, 100));
        else if (spec.toLowerCase() === 'e') rendered = number.toExponential(Math.min(digits, 100));
        else rendered = number.toPrecision(Math.max(1, Math.min(digits || 1, 100)));
        if (spec === spec.toUpperCase()) rendered = rendered.toUpperCase();
      }
      const sign = number < 0 ? '-' : flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '';
      rendered = rendered.replace(/^-/, '');
      const body = `${sign}${rendered}`;
      const pad = Math.max(0, width - body.length);
      if (flags.includes('-')) return body + ' '.repeat(pad);
      if (flags.includes('0') && precision === undefined) return sign + '0'.repeat(pad) + rendered;
      return ' '.repeat(pad) + body;
    });
    ctx.stdout(out);
    return 0;
  },
};
