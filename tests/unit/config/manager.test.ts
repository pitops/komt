import { describe, test, expect } from 'bun:test';
import { getConfigPath, getConfigDir } from '../../../src/config/manager.js';
import { homedir } from 'os';
import { join } from 'path';

describe('Config Manager', () => {
  test('getConfigDir returns ~/.gita', () => {
    const dir = getConfigDir();
    expect(dir).toBe(join(homedir(), '.gita'));
  });

  test('getConfigPath returns ~/.gita/config.json', () => {
    const path = getConfigPath();
    expect(path).toBe(join(homedir(), '.gita', 'config.json'));
  });
});
