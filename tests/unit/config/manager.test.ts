import { describe, test, expect } from 'bun:test';
import { getConfigPath, getConfigDir } from '../../../src/config/manager.js';
import { homedir } from 'os';
import { join } from 'path';

describe('Config Manager', () => {
  test('getConfigDir returns ~/.komt', () => {
    const dir = getConfigDir();
    expect(dir).toBe(join(homedir(), '.komt'));
  });

  test('getConfigPath returns ~/.komt/config.json', () => {
    const path = getConfigPath();
    expect(path).toBe(join(homedir(), '.komt', 'config.json'));
  });
});
