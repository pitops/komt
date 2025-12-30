import ora, { type Ora } from 'ora';
import chalk from 'chalk';

export function createSpinner(text: string): Ora {
  return ora(text).start();
}

export function updateSpinner(spinner: Ora, text: string): void {
  spinner.text = text;
}

export function succeedSpinner(spinner: Ora, text?: string): void {
  spinner.succeed(text);
}

export function failSpinner(spinner: Ora, text?: string): void {
  spinner.fail(text);
}

export function showProgress(message: string): void {
  console.log(chalk.cyan('├─'), message);
}

export function showSuccess(message: string): void {
  console.log(chalk.green('✓'), message);
}

export function showError(message: string): void {
  console.log(chalk.red('✗'), message);
}

export function showWarning(message: string): void {
  console.log(chalk.yellow('⚠'), message);
}

export function drawSeparator(): void {
  console.log(chalk.gray('━'.repeat(50)));
}
