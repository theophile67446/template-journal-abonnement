const { spawn } = require('node:child_process');

const mode = (process.env.STRAPI_RUN_MODE || 'start').trim().toLowerCase();
const command = mode === 'develop' || mode === 'dev' ? 'develop' : 'start';

const child = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['strapi', command],
    {
        stdio: 'inherit',
        env: process.env,
    }
);

child.on('exit', (code, signal) => {
    if (signal) {
        process.kill(process.pid, signal);
        return;
    }

    process.exit(code ?? 0);
});
