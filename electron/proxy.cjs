const http = require('http');
const https = require('https');
const zlib = require('zlib');
const { URL } = require('url');

const DEFAULT_USER_AGENT = 'VLC/3.0.20 LibVLC/3.0.20';

const httpAgent = new http.Agent({
  keepAlive: true,
  maxSockets: 64,
});

const httpsAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 64,
  rejectUnauthorized: false,
});

function buildProxyUrl(baseProxyUrl, targetUrl, ua, ref) {
  const params = new URLSearchParams();
  params.set('url', targetUrl);
  if (ua) params.set('ua', ua);
  if (ref) params.set('ref', ref);
  return `${baseProxyUrl}/proxy?${params.toString()}`;
}

function resolveUrlSafe(raw, base) {
  try {
    return new URL(raw, base).toString();
  } catch {
    return raw;
  }
}

function rewriteM3u8(content, finalUrl, baseProxyUrl, ua, ref) {
  const lines = content.split(/\r?\n/);
  const rewritten = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return line;

    if (trimmed.startsWith('#')) {
      // Rewrite URI="..." attributes inside tags like EXT-X-KEY, EXT-X-MEDIA, EXT-X-MAP
      if (trimmed.includes('URI="')) {
        return line.replace(/URI="([^"]+)"/g, (_, uriVal) => {
          const abs = resolveUrlSafe(uriVal, finalUrl);
          return `URI="${buildProxyUrl(baseProxyUrl, abs, ua, ref)}"`;
        });
      }
      return line;
    }

    const abs = resolveUrlSafe(trimmed, finalUrl);
    return buildProxyUrl(baseProxyUrl, abs, ua, ref);
  });

  return rewritten.join('\n');
}

function requestWithRedirects(targetUrl, options = {}, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (redirectCount > 10) {
      return reject(new Error('Çok fazla yönlendirme (redirect) oluştu.'));
    }

    let parsed;
    try {
      parsed = new URL(targetUrl);
    } catch {
      return reject(new Error(`Geçersiz URL: ${targetUrl}`));
    }

    const isHttps = parsed.protocol === 'https:';
    const lib = isHttps ? https : http;
    const headers = {
      'User-Agent': options.ua || DEFAULT_USER_AGENT,
      Accept: '*/*',
      'Accept-Encoding': options.allowGzip ? 'gzip, deflate' : 'identity',
      Connection: 'keep-alive',
    };

    if (options.ref) {
      headers.Referer = options.ref;
    }
    if (options.range) {
      headers.Range = options.range;
    }

    const req = lib.request(
      parsed,
      {
        method: options.method || 'GET',
        headers,
        agent: isHttps ? httpsAgent : httpAgent,
        timeout: options.timeout || 20000,
      },
      (res) => {
        const status = res.statusCode || 200;
        if (
          status >= 300 &&
          status < 400 &&
          res.headers.location &&
          redirectCount < 10
        ) {
          res.resume();
          const nextUrl = resolveUrlSafe(res.headers.location, targetUrl);
          requestWithRedirects(nextUrl, options, redirectCount + 1)
            .then(resolve)
            .catch(reject);
          return;
        }
        resolve({ res, req, finalUrl: targetUrl });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Sunucu yanıt vermedi (zaman aşımı).'));
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (options.signal) {
      const onAbort = () => {
        req.destroy();
      };
      if (options.signal.aborted) {
        req.destroy();
      } else {
        options.signal.addEventListener('abort', onAbort, { once: true });
      }
    }

    req.end();
  });
}

async function fetchTextRemote(targetUrl, ua = DEFAULT_USER_AGENT, timeout = 35000) {
  const { res, finalUrl } = await requestWithRedirects(targetUrl, {
    ua,
    allowGzip: true,
    timeout,
  });

  if (res.statusCode && res.statusCode >= 400) {
    res.resume();
    throw new Error(`HTTP ${res.statusCode} hatası (${finalUrl})`);
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let stream = res;
    const enc = (res.headers['content-encoding'] || '').toLowerCase();
    const isGzUrl = finalUrl.toLowerCase().split('?')[0].endsWith('.gz');

    if (enc.includes('gzip') || isGzUrl) {
      const gunzip = zlib.createGunzip();
      gunzip.on('error', (err) => {
        // Fallback if server lied about gzip
        reject(err);
      });
      stream = res.pipe(gunzip);
    } else if (enc.includes('deflate')) {
      stream = res.pipe(zlib.createInflate());
    }

    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => {
      try {
        const buffer = Buffer.concat(chunks);
        resolve(buffer.toString('utf8'));
      } catch (e) {
        reject(e);
      }
    });
    stream.on('error', reject);
  });
}

function createProxyServer() {
  return new Promise((resolve, reject) => {
    let baseProxyUrl = '';

    const server = http.createServer(async (req, res) => {
      // Universal CORS headers
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', '*');
      res.setHeader('Access-Control-Expose-Headers', '*');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');

      if (reqUrl.pathname === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
        return;
      }

      if (reqUrl.pathname === '/proxy') {
        const target = reqUrl.searchParams.get('url');
        const ua = reqUrl.searchParams.get('ua') || DEFAULT_USER_AGENT;
        const ref = reqUrl.searchParams.get('ref') || '';

        if (!target) {
          res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Eksik url parametresi');
          return;
        }

        const abortController = new AbortController();
        req.on('close', () => {
          abortController.abort();
        });

        try {
          const { res: upstreamRes, req: upstreamReq, finalUrl } =
            await requestWithRedirects(target, {
              ua,
              ref,
              method: req.method === 'HEAD' ? 'HEAD' : 'GET',
              range: req.headers.range,
              allowGzip: false,
              timeout: 25000,
              signal: abortController.signal,
            });

          const contentType = (upstreamRes.headers['content-type'] || '').toLowerCase();
          const urlPathLower = finalUrl.toLowerCase().split('?')[0];
          const looksLikeM3u8 =
            urlPathLower.endsWith('.m3u8') ||
            urlPathLower.endsWith('.m3u') ||
            contentType.includes('mpegurl') ||
            contentType.includes('x-mpegurl');

          if (looksLikeM3u8 && req.method !== 'HEAD') {
            const chunks = [];
            upstreamRes.on('data', (c) => chunks.push(c));
            upstreamRes.on('end', () => {
              if (res.writableEnded) return;
              const rawBuffer = Buffer.concat(chunks);
              const text = rawBuffer.toString('utf8');
              if (text.trimStart().startsWith('#EXTM3U')) {
                const rewritten = rewriteM3u8(text, finalUrl, baseProxyUrl, ua, ref);
                res.writeHead(upstreamRes.statusCode || 200, {
                  'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
                  'Cache-Control': 'no-cache, no-store',
                });
                res.end(rewritten);
              } else {
                res.writeHead(upstreamRes.statusCode || 200, {
                  'Content-Type': upstreamRes.headers['content-type'] || 'application/octet-stream',
                });
                res.end(rawBuffer);
              }
            });
            upstreamRes.on('error', () => {
              if (!res.headersSent) res.writeHead(502);
              res.end();
            });
            return;
          }

          // Stream binary / TS / MP4 / Image directly without buffering
          const forwardHeaders = {};
          const passList = [
            'content-type',
            'content-length',
            'content-range',
            'accept-ranges',
            'cache-control',
            'etag',
            'last-modified',
          ];
          for (const key of passList) {
            if (upstreamRes.headers[key]) {
              forwardHeaders[key] = upstreamRes.headers[key];
            }
          }
          if (!forwardHeaders['content-type']) {
            if (urlPathLower.endsWith('.ts')) {
              forwardHeaders['content-type'] = 'video/mp2t';
            } else {
              forwardHeaders['content-type'] = 'application/octet-stream';
            }
          }

          res.writeHead(upstreamRes.statusCode || 200, forwardHeaders);
          upstreamRes.pipe(res);

          res.on('close', () => {
            upstreamRes.destroy();
            upstreamReq.destroy();
          });

          upstreamRes.on('error', () => {
            if (!res.writableEnded) res.end();
          });
        } catch (err) {
          if (!res.headersSent) {
            res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
          }
          if (!res.writableEnded) {
            res.end(`Proxy hatası: ${err.message}`);
          }
        }
        return;
      }

      res.writeHead(404);
      res.end('Not Found');
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseProxyUrl = `http://127.0.0.1:${addr.port}`;
      resolve({
        server,
        port: addr.port,
        baseProxyUrl,
      });
    });
  });
}

module.exports = {
  createProxyServer,
  fetchTextRemote,
  DEFAULT_USER_AGENT,
};
