// PeerServer et relais MQTT locaux, plus le site. node srv.js <site> <port>
const http = require('http'), fs = require('fs'), path = require('path'), { ExpressPeerServer } = require('peer'), { WebSocketServer, createWebSocketStream } = require('ws');
const site = process.argv[2], P = +process.argv[3]; const { PeerServer } = require('peer'); PeerServer({ port: P + 1, path: '/', host: '127.0.0.1' });
const aedes = require('aedes')(), h = http.createServer().listen(P + 2); new WebSocketServer({ server: h, handleProtocols: () => 'mqtt' }).on('connection', (s) => aedes.handle(createWebSocketStream(s)));
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg', woff2: 'font/woff2' };
http.createServer((q, r) => { let u = q.url.split('?')[0].replace('/jeux-kayou', ''); if (u.endsWith('/')) u += 'index.html'; fs.readFile(path.join(site, u), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[u.split('.').pop()] || 'text/plain' }); r.end(e ? '' : d); }); }).listen(P, () => console.log('pret'));
