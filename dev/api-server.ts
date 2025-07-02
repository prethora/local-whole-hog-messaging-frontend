import express, { Express } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app: Express = express();

const target: string = process.env.WHOLE_HOG_API_SERVER_PROXY_ADDRESS ?? '';

if (!target) {
    console.error('Error: The WHOLE_HOG_API_SERVER_PROXY_ADDRESS environment variable is not set.');
    process.exit(1);
}

app.use(
    '/',
    createProxyMiddleware({
        target,
        changeOrigin: true,
        secure: false,
    }),
);

const PORT = 5045;

app.listen(PORT, () => {
    console.log(`API server listening on http://localhost:${PORT}`);
});
