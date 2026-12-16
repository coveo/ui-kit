import fc from 'fast-check';

// Mutation testing sets FC_SEED (see stryker.config.mjs), so the laws draw the same inputs in the
// coverage run and in every mutant run, and a score doesn't change from one run to the next. A
// plain test run leaves it unset and draws new inputs each time.
if (process.env.FC_SEED) {
  fc.configureGlobal({seed: Number(process.env.FC_SEED)});
}
