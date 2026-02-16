import chalk from 'chalk';

const green = chalk.hex('#00ff41');
const red = chalk.hex('#ff1744');
const yellow = chalk.hex('#ffab00');
const dim = chalk.dim;
const bold = chalk.bold;

export function printBanner() {
  console.log('');
  console.log(red('  ╔╦╗╔═╗╔╦╗╔═╗╔═╗═╗ ╦╔╦╗╦═╗╔═╗╔═╗╔╦╗'));
  console.log(red('  ║║║║╣  ║ ╠═╣║╣ ╔╩╦╝ ║ ╠╦╝╠═╣║   ║ ') + dim('  v1.0.0'));
  console.log(red('  ╩ ╩╚═╝ ╩ ╩ ╩╚═╝╩ ╚═ ╩ ╩╚═╩ ╩╚═╝ ╩ ') + dim('  Privacy-first metadata CLI'));
  console.log('');
}

export function printAnalysis(result) {
  const riskColor = result.riskLevel === 'high' ? red : result.riskLevel === 'medium' ? yellow : green;

  console.log(dim('─'.repeat(60)));
  console.log(bold('  File: ') + result.filePath);
  console.log(bold('  Risk: ') + riskColor(`${result.riskScore}% ${result.riskLevel.toUpperCase()}`));
  console.log(bold('  Tags: ') + dim(`${result.tagCount} metadata fields found`));
  console.log(dim('─'.repeat(60)));

  if (result.gps) {
    console.log(red('  ⚠ GPS: ') + `${result.gps.latitude.toFixed(6)}, ${result.gps.longitude.toFixed(6)}`);
  }
  if (result.serialNumber) {
    console.log(red('  ⚠ Serial: ') + result.serialNumber);
  }
  if (result.make || result.cameraModel) {
    console.log(yellow('  ◆ Camera: ') + [result.make, result.cameraModel].filter(Boolean).join(' '));
  }
  if (result.lensModel) {
    console.log(yellow('  ◆ Lens: ') + result.lensModel);
  }
  if (result.dateTime) {
    console.log(yellow('  ◆ Date: ') + result.dateTime);
  }
  if (result.software) {
    console.log(dim('  ○ Software: ') + result.software);
  }

  if (result.tagCount === 0) {
    console.log(green('  ✓ No privacy-sensitive metadata found'));
  }

  console.log('');
}

export function printAllTags(tags) {
  if (Object.keys(tags).length === 0) {
    console.log(dim('  No metadata tags to display'));
    return;
  }
  const maxKeyLen = Math.min(Math.max(...Object.keys(tags).map(k => k.length)), 35);
  for (const [key, value] of Object.entries(tags)) {
    const k = key.padEnd(maxKeyLen);
    console.log(dim(`  ${k}  `) + green(String(value)));
  }
  console.log('');
}

export function printMenu() {
  console.log(dim('─'.repeat(60)));
  console.log(green('  [1]') + bold(' Analyze metadata'));
  console.log(green('  [2]') + bold(' Clean metadata'));
  console.log(green('  [3]') + bold(' Compare files'));
  console.log(red('  [0]') + bold(' Exit'));
  console.log(dim('─'.repeat(60)));
  console.log('');
}

export function printSuccess(msg) {
  console.log(green('  ✓ ') + msg);
}

export function printError(msg) {
  console.log(red('  ✗ ') + msg);
}
