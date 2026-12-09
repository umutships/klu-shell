import type { CommandDefinition } from '../shell/types';
import { tryParseArgs } from './_utils';

export const rmdir: CommandDefinition = {
  name: 'rmdir', summary: 'Boş dizinleri siler.', usage: 'rmdir [-p] DİZİN...', completion: 'dirs',
  manPage: `AD\n    rmdir - boş dizinleri siler\n\nKULLANIM\n    rmdir DİZİN...\n\nAÇIKLAMA\n    Yalnızca boş dizinleri kaldırır. Dolu dizinleri silmez.\n`,
  run(args, ctx) {
    const parsed = tryParseArgs(ctx, args, '', {}, 2);
    if (!parsed) return 2;
    if (!parsed.operands.length) { ctx.stderr("rmdir: missing operand\nTry 'rmdir --help' for more information.\n"); return 2; }
    let status = 0;
    for (const target of parsed.operands) {
      const path = ctx.resolve(target);
      try {
        ctx.fs.rmdir(path);
      } catch (error) {
        ctx.stderr(`rmdir: failed to remove '${target}': ${error instanceof Error ? error.message : String(error)}\n`); status = 1;
      }
    }
    return status;
  },
};
