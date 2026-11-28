import { defineConfig } from 'vitest/config';

const pure = ['liveScoring','liveRanking','liveAvatarParity','liveDeletePolicy']
  .map(name => 'tests/live-quiz/' + name + '.test.ts')
  .concat('tests/director/directorCatalog.test.ts', 'tests/access/accessPolicy.test.ts', 'tests/access/seedGuard.test.ts');
const unit = process.env.TAI_APP_ENV === 'local-unit';
if (!unit && process.env.TAI_APP_ENV !== 'local-test') throw new Error('E_CMD_PROFILE');

export default defineConfig({
  // No Vite/dotenv files for either suite.
  envDir: false,
  test: {
    environment: 'node',
    include: unit ? pure : ['tests/**/*.test.ts'],
    exclude: unit ? [] : pure,
    setupFiles: unit ? [] : ['tests/setup.ts'],
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 60000,
  },
});
