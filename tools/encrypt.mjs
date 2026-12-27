// Usage: PASS='...' node tools/encrypt.mjs plain.json trip.enc.json
// Keeps the salt of an existing file, so that phones already unlocked stay unlocked.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';import {pbkdf2Sync,randomBytes,createCipheriv} from 'node:crypto';
const [,,src,out]=process.argv,pass=process.env.PASS?.trim().toLowerCase().replace(/[\s-]+/g,'-');if(!pass||!src||!out)throw new Error('PASS, source and target are needed');
JSON.parse(readFileSync(src));const iter=600000,old=existsSync(out)?JSON.parse(readFileSync(out)):null,salt=old?Buffer.from(old.salt,'base64'):randomBytes(16),iv=randomBytes(12);
const c=createCipheriv('aes-256-gcm',pbkdf2Sync(pass,salt,iter,32,'sha256'),iv),data=Buffer.concat([c.update(readFileSync(src)),c.final(),c.getAuthTag()]);
writeFileSync(out,JSON.stringify({v:1,iter,salt:salt.toString('base64'),iv:iv.toString('base64'),data:data.toString('base64')}));
