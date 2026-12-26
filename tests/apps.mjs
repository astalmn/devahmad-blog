// Run after the site build. Reuse the Playwright environment from tests/browser.py.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
execFileSync(process.env.PYTHON || 'python3', [fileURLToPath(new URL('./app_checks.py', import.meta.url))], {stdio:'inherit'});
