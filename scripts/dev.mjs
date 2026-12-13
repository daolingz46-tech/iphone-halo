import { createServer } from 'node:http';
import { compile } from './build.mjs';

const port = Number(process.env.PORT || 4173);
const server = createServer((req, res) => {
  if (
    !['/', '/index.html'].includes(req.url?.split('?')[0]) ||
    !['GET', 'HEAD'].includes(req.method)
  ) {
    res.writeHead(404).end();
    return;
  }
  try {
    const html = compile({ minify: false });
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
  } catch (error) {
    console.error(error);
    res
      .writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      .end('Build failed. See the terminal for details.');
  }
});
server.listen(port, '127.0.0.1', () =>
  console.log('http://127.0.0.1:' + server.address().port + '/'),
);
