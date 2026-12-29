/* Charge les règles comme dans la page : const { Partie, Battle, PTEROS } = require('./regles.js') */
const fs = require('fs'), lire = f => fs.readFileSync(__dirname + '/../src/' + f, 'utf8'), M = { exports: {} }; new Function('module', lire('monde.js') + lire('battle.js'))(M); module.exports = M.exports;
