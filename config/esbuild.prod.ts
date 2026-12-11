import process from 'node:process';
import esbuild from 'esbuild';

import common from './esbuild.common.ts';

const ctx = await esbuild.context(common);
if (process.argv.includes('--watch')) {
  await ctx.watch();
} else {
  await ctx.rebuild();
  await ctx.dispose();
}
