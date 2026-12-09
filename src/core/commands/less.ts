import type { CommandDefinition } from '../shell/types';
import { readInputs } from './_utils';

export const less: CommandDefinition = {
  name: 'less', summary: 'Dosya içeriğini sayfalı görüntüler.', usage: 'less [DOSYA...]', completion: 'files',
  manPage: `AD\n    less - dosya içeriğini görüntüler\n\nKULLANIM\n    less [DOSYA...]\n\nAÇIKLAMA\n    Tarayıcı simülatöründe etkileşimsiz olarak dosya içeriğini gösterir.\n`,
  run(args, ctx) {
    const { inputs, failed } = readInputs(ctx, args);
    ctx.stdout(inputs.map((input) => input.text).join(''));
    return failed ? 1 : 0;
  },
};
