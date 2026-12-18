// Creates server/.env for local development: `npm run setup:env`
//
// - JWT_SECRET is generated on this computer with crypto.randomBytes.
// - Passwords are typed into the terminal, hidden, and only written to .env.
// - Nothing secret is ever printed to the screen.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

const EXAMPLE_PATH = new URL('../.env.example', import.meta.url);
const ENV_PATH = new URL('../.env', import.meta.url);

const DB_USER = 'postgres';
const DB_HOST = 'localhost';
const DB_PORT = 5432;
const DB_NAME = 'slow_ember_shop';
const DEFAULT_ADMIN_EMAIL = 'admin@slowember.test';

// Characters that would break an unquoted value in a .env file.
const UNSAFE_ENV_CHARACTERS = /[\s#"'`\\]/;

// Everything readline prints goes through here, so typing can be hidden.
const output = new Writable({
  write(chunk, encoding, callback) {
    if (!output.muted) {
      process.stdout.write(chunk, encoding);
    }
    callback();
  },
});
output.muted = false;

const rl = createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
rl.on('SIGINT', () => {
  process.stdout.write('\nCancelled. server/.env was not changed.\n');
  process.exit(130);
});

async function ask(question, { hidden = false } = {}) {
  if (!hidden) {
    return (await rl.question(question)).trim();
  }
  process.stdout.write(question);
  output.muted = true;
  try {
    return await rl.question('');
  } finally {
    output.muted = false;
    process.stdout.write('\n');
  }
}

function setValue(text, key, value) {
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  // A function as the replacement, so a "$" inside a password is kept as it is.
  if (pattern.test(text)) {
    return text.replace(pattern, () => `${key}=${value}`);
  }
  return `${text.trimEnd()}\n${key}=${value}\n`;
}

function hasValue(text, key) {
  return new RegExp(`^${key}=\\S+`, 'm').test(text);
}

async function askDatabasePassword() {
  for (;;) {
    const password = await ask(`PostgreSQL password for the "${DB_USER}" user (hidden): `, { hidden: true });
    if (password.length > 0) {
      return password;
    }
    console.log('  The password cannot be empty.');
  }
}

async function askAdminEmail() {
  for (;;) {
    const email = (await ask(`Admin email [${DEFAULT_ADMIN_EMAIL}]: `)) || DEFAULT_ADMIN_EMAIL;
    if (/^[^\s@"'#]+@[^\s@"'#]+\.[^\s@"'#]+$/.test(email)) {
      return email.toLowerCase();
    }
    console.log('  Please enter a valid email address.');
  }
}

async function askAdminPassword(databasePassword) {
  for (;;) {
    const password = await ask('New admin password, 12 to 72 characters (hidden): ', { hidden: true });
    if (password.length < 12 || password.length > 72) {
      console.log('  The admin password must be 12 to 72 characters long.');
      continue;
    }
    if (UNSAFE_ENV_CHARACTERS.test(password)) {
      console.log('  Please do not use spaces, #, quotes or backslashes in this password.');
      continue;
    }
    if (password === databasePassword) {
      console.log('  Please use a different password from the database password.');
      continue;
    }
    const again = await ask('Type the admin password again (hidden): ', { hidden: true });
    if (again !== password) {
      console.log('  The two passwords do not match. Please try again.');
      continue;
    }
    return password;
  }
}

async function main() {
  const hasEnv = existsSync(ENV_PATH);
  let text = readFileSync(hasEnv ? ENV_PATH : EXAMPLE_PATH, 'utf8');

  if (hasEnv && (hasValue(text, 'DATABASE_URL') || hasValue(text, 'JWT_SECRET'))) {
    const answer = await ask('server/.env is already filled in. Replace its values? (y/N): ');
    if (answer.toLowerCase() !== 'y') {
      console.log('Nothing was changed.');
      return;
    }
  }

  console.log(`\nThis creates server/.env for the local database "${DB_NAME}" on ${DB_HOST}:${DB_PORT}.`);
  console.log('What you type for passwords is hidden and is not shown on the screen.\n');

  const databasePassword = await askDatabasePassword();
  const adminEmail = await askAdminEmail();
  const adminPassword = await askAdminPassword(databasePassword);

  // encodeURIComponent keeps symbols in the password from breaking the URL.
  const databaseUrl = `postgres://${DB_USER}:${encodeURIComponent(databasePassword)}@${DB_HOST}:${DB_PORT}/${DB_NAME}`;
  const jwtSecret = randomBytes(48).toString('hex');

  text = setValue(text, 'DATABASE_URL', databaseUrl);
  text = setValue(text, 'JWT_SECRET', jwtSecret);
  text = setValue(text, 'ADMIN_EMAIL', adminEmail);
  text = setValue(text, 'ADMIN_PASSWORD', adminPassword);

  writeFileSync(ENV_PATH, text, { encoding: 'utf8', mode: 0o600 });

  console.log('\nSaved server/.env. A new JWT_SECRET was generated on this computer.');
  console.log('Next step: npm run db:setup');
}

try {
  await main();
} finally {
  rl.close();
}
