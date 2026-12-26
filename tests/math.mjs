import assert from 'node:assert/strict';
import * as m from '../site/assets/js/math.js';
import qr from '../site/assets/js/qr.js';
assert.deepEqual(m.subnet('192.168.1.7/24'),['192.168.1.0','255.255.255.0','192.168.1.255','192.168.1.1','192.168.1.254',254]);
assert.equal(m.subnet('0.0.0.0/0')[5],4294967294);
assert.equal(m.subnet('255.255.255.255/32')[4],'255.255.255.255');
assert.equal(m.subnet('10.1.0.1/31')[5],2);
for (const bad of ['256.0.0.1/24','192.168.1/24','192.168.1.1/40','1.2.3.4/'])assert.throws(()=>m.subnet(bad));
assert.equal(m.base('FF',16)[1],'255');assert.equal(m.base('110',2)[1],'6');assert.equal(m.base('-11',10)[0],'-1011');assert.throws(()=>m.base('12',2));
assert.equal(m.base('18446744073709551616',10)[2],'10000000000000000');
assert.deepEqual(m.rgb('#ff0000'),['#FF0000','rgb(255, 0, 0)','hsl(0, 100%, 50%)']);assert.throws(()=>m.rgb('blue'));
assert.equal(m.rgb('#ffffff')[2],'hsl(0, 0%, 100%)');
for(let s of ['السلام عليكم 🍀','DevAhmad','123','أهلاً \n World!'])assert.equal(m.codec(m.codec(s,true),false),s);
assert.throws(()=>m.codec('%%%',false));
assert.equal(m.convert(32,2,'°F','°C'),0);assert.equal(m.convert(1,3,'GiB','MiB'),1024);
assert.equal(m.convert(2,0,'km','m'),2000);assert.equal(m.convert(1,1,'kg','g'),1000);
assert.throws(()=>m.convert(-1,2,'K','°F'));assert.equal(m.words('Hello مرحبا 👋')[0],2);
for(let [name,truth] of Object.entries({AND:'0001',OR:'0111',XOR:'0110',NAND:'1110',NOR:'1000',XNOR:'1001',NOT:'1100'}))assert.equal([0,1,2,3].map(i=>m.gates[name](i>>1,i%2)).join(''),truth);
for(let text of ['DevAhmad','نص عربي','https://devahmad-blog.pages.dev/']){const code=qr(0,'M');code.addData(text);code.make();assert.match(code.createSvgTag({scalable:true}),/<path/)}
console.log('Passed math, text, invalid-input, QR and truth-table checks')
