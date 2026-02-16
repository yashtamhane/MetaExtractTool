#!/usr/bin/env node

import { Command } from 'commander';
import { createInterface } from 'readline/promises';
import { resolve, basename, dirname, extname, join } from 'path';
import { access, rename } from 'fs/promises';
import { analyzeFile } from '../lib/analyzer.js';
import { scrubFile, isSupported } from '../lib/scrubber.js';
import { printBanner, printMenu, printAnalysis, printAllTags, printSuccess, printError } from '../lib/display.js';
import chalk from 'chalk';

const green = chalk.hex('#00ff41');
const dim = chalk.dim;

// ─── INTERACTIVE MODE ──────────────────────────────────
async function interactiveMode() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });

  const ask = async (prompt) => {
    const answer = await rl.question(green('  ' + prompt + ' > '));
    return answer.trim();
  };

  printBanner();
  printMenu();

  while (true) {
    const choice = await ask('Select');

    if (choice === '0') {
      console.log(dim('\n  Goodbye.\n'));
      rl.close();
      process.exit(0);
    }

    if (choice === '1') {
      // ─── Analyze ───
      const paths = await ask('File path(s)');
      if (!paths) { printError('No file provided'); console.log(''); continue; }
      const verbose = await ask('Verbose? (y/N)');
      const showAll = verbose.toLowerCase() === 'y';

      const files = paths.split(/\s+/);
      const results = [];
      for (const file of files) {
        const resolved = resolve(file);
        try {
          await access(resolved);
          const result = await analyzeFile(resolved);
          results.push(result);
          printAnalysis(result);
          if (showAll) printAllTags(result.tags);
        } catch (err) {
          printError(`${file}: ${err.message}`);
        }
      }
      const total = results.length;
      const risky = results.filter(r => r.riskLevel === 'high').length;
      console.log(`  Scanned ${total} file${total !== 1 ? 's' : ''}`);
      if (risky > 0) printError(`${risky} file${risky !== 1 ? 's' : ''} with HIGH privacy risk`);
      console.log('');

    } else if (choice === '2') {
      // ─── Clean ───
      const paths = await ask('File path(s)');
      if (!paths) { printError('No file provided'); console.log(''); continue; }
      const outputDir = await ask('Output directory (Enter to skip)');
      const overwrite = await ask('Overwrite originals? (y/N)');
      const doOverwrite = overwrite.toLowerCase() === 'y';

      const files = paths.split(/\s+/);
      let cleaned = 0;
      let failed = 0;

      for (const file of files) {
        const resolved = resolve(file);
        try {
          await access(resolved);
          if (!isSupported(resolved)) {
            printError(`${file}: Unsupported file type (${extname(resolved)})`);
            failed++;
            continue;
          }

          let outputPath;
          if (doOverwrite) {
            outputPath = resolved + '.tmp_clean';
          } else if (outputDir) {
            outputPath = join(resolve(outputDir), `clean_${basename(resolved)}`);
          } else {
            outputPath = join(dirname(resolved), `clean_${basename(resolved)}`);
          }

          await scrubFile(resolved, outputPath);

          if (doOverwrite) {
            await rename(outputPath, resolved);
            printSuccess(`${basename(resolved)} — metadata stripped (overwritten)`);
          } else {
            printSuccess(`${basename(resolved)} → ${basename(outputPath)}`);
          }
          cleaned++;
        } catch (err) {
          printError(`${file}: ${err.message}`);
          failed++;
        }
      }
      console.log('');
      console.log(`  Done: ${cleaned} cleaned, ${failed} failed`);
      console.log('');

    } else if (choice === '3') {
      // ─── Compare ───
      const original = await ask('Original file');
      if (!original) { printError('No file provided'); console.log(''); continue; }
      const cleaned = await ask('Cleaned file');
      if (!cleaned) { printError('No file provided'); console.log(''); continue; }

      try {
        const origResult = await analyzeFile(resolve(original));
        const cleanResult = await analyzeFile(resolve(cleaned));

        console.log('  ORIGINAL:');
        printAnalysis(origResult);
        console.log('  CLEANED:');
        printAnalysis(cleanResult);

        const removed = origResult.tagCount - cleanResult.tagCount;
        if (removed > 0) {
          printSuccess(`${removed} metadata tags removed`);
        } else if (removed === 0) {
          printError('No metadata was removed — files may be identical');
        }
        console.log('');
      } catch (err) {
        printError(err.message);
      }

    } else {
      printError('Invalid option. Pick 0-3.');
      console.log('');
    }

    printMenu();
  }
}

// ─── CLI MODE (commander) ──────────────────────────────
const program = new Command();

program
  .name('metaextract')
  .description('Privacy-first metadata analysis and scrubbing CLI')
  .version('1.0.0');

// ─── ANALYZE ────────────────────────────────────────────
program
  .command('analyze <files...>')
  .alias('scan')
  .description('Analyze metadata in one or more files')
  .option('-v, --verbose', 'Show all metadata tags')
  .option('-j, --json', 'Output as JSON')
  .action(async (files, opts) => {
    if (!opts.json) printBanner();

    const results = [];
    for (const pattern of files) {
      const resolved = resolve(pattern);
      try {
        await access(resolved);
        const result = await analyzeFile(resolved);
        results.push(result);

        if (!opts.json) {
          printAnalysis(result);
          if (opts.verbose) printAllTags(result.tags);
        }
      } catch (err) {
        if (!opts.json) printError(`${pattern}: ${err.message}`);
      }
    }

    if (opts.json) {
      console.log(JSON.stringify(results, null, 2));
    }

    if (!opts.json) {
      const total = results.length;
      const risky = results.filter(r => r.riskLevel === 'high').length;
      console.log(`  Scanned ${total} file${total !== 1 ? 's' : ''}`);
      if (risky > 0) printError(`${risky} file${risky !== 1 ? 's' : ''} with HIGH privacy risk`);
      console.log('');
    }
  });

// ─── CLEAN ──────────────────────────────────────────────
program
  .command('clean <files...>')
  .alias('scrub')
  .description('Strip all metadata from one or more files')
  .option('-o, --output <dir>', 'Output directory (default: same directory with clean_ prefix)')
  .option('--overwrite', 'Overwrite original files instead of creating clean_ copies')
  .action(async (files, opts) => {
    printBanner();

    let cleaned = 0;
    let failed = 0;

    for (const pattern of files) {
      const resolved = resolve(pattern);
      try {
        await access(resolved);

        if (!isSupported(resolved)) {
          printError(`${pattern}: Unsupported file type (${extname(resolved)})`);
          failed++;
          continue;
        }

        let outputPath;
        if (opts.overwrite) {
          outputPath = resolved + '.tmp_clean';
        } else if (opts.output) {
          outputPath = join(resolve(opts.output), `clean_${basename(resolved)}`);
        } else {
          outputPath = join(dirname(resolved), `clean_${basename(resolved)}`);
        }

        await scrubFile(resolved, outputPath);

        if (opts.overwrite) {
          await rename(outputPath, resolved);
          printSuccess(`${basename(resolved)} — metadata stripped (overwritten)`);
        } else {
          printSuccess(`${basename(resolved)} → ${basename(outputPath)}`);
        }

        cleaned++;
      } catch (err) {
        printError(`${pattern}: ${err.message}`);
        failed++;
      }
    }

    console.log('');
    console.log(`  Done: ${cleaned} cleaned, ${failed} failed`);
    console.log('');
  });

// ─── COMPARE ────────────────────────────────────────────
program
  .command('compare <original> <cleaned>')
  .description('Compare metadata between original and cleaned file')
  .action(async (original, cleaned) => {
    printBanner();

    try {
      const origResult = await analyzeFile(resolve(original));
      const cleanResult = await analyzeFile(resolve(cleaned));

      console.log('  ORIGINAL:');
      printAnalysis(origResult);

      console.log('  CLEANED:');
      printAnalysis(cleanResult);

      const removed = origResult.tagCount - cleanResult.tagCount;
      if (removed > 0) {
        printSuccess(`${removed} metadata tags removed`);
      } else if (removed === 0) {
        printError('No metadata was removed — files may be identical');
      }
      console.log('');
    } catch (err) {
      printError(err.message);
    }
  });

if (process.argv.length <= 2) {
  interactiveMode();
} else {
  program.parse();
}
