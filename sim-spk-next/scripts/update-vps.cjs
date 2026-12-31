const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
process.chdir(path.join(__dirname, '..'));
const host = 'root@187.53.128.184';
const key = path.join(os.homedir(), '.ssh', 'sim_spk_deploy');
const ssh = ['-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=12'];
const script = fs.readFileSync('scripts/deploy-vps.py','utf8').replace(/\r\n/g,'\n');
const payload = Buffer.from(script).toString('base64');
const bin = name => process.platform === 'win32' ?
  path.join(process.env.SystemRoot, 'System32', 'OpenSSH', name+'.exe') : name;

function run(command, args, capture=false) {
  const p = spawnSync(command, args, {encoding:'utf8', stdio:capture ? ['inherit','pipe','inherit'] : 'inherit'});
  if (p.error) throw p.error;
  if (p.status !== 0) throw Error(path.basename(command)+' '+args[0]+' gagal');
  return capture ? p.stdout.trimEnd() : '';
}
const git = (...args) => run('git',args,true);
const check = (ok,msg) => { if (!ok) throw Error(msg); };
const split = value => value.split('\0').filter(Boolean);
const toolFiles = ['UPDATE-VPS.bat','SETUP-SSH.bat','scripts/update-vps.cjs','scripts/deploy-vps.py','docs/UPDATE-VPS.md','tests/deploy-vps.test.py'];
function allowed(file) {
  return toolFiles.includes(file) || ['package.json','package-lock.json','next.config.mjs'].includes(file) ||
    (/^(src|tests|public|scripts)\//.test(file) && !/(^|\/)\.|secret|credential|password|backup|private[-_]?key/i.test(file) &&
    /\.(js|mjs|jsx|ts|tsx|css|svg|png|webp|jpg|ico|woff2|html)$/.test(file));
}
function setup() {
  fs.mkdirSync(path.dirname(key), {recursive:true});
  if (!fs.existsSync(key)) run(bin('ssh-keygen'),['-t','ed25519','-f',key,'-C','sim-spk-deploy','-N','']);
  const pub = fs.readFileSync(key+'.pub','utf8').trim();
  check(/^ssh-ed25519 [A-Za-z0-9+/=]+ sim-spk-deploy$/.test(pub),'Kunci publik tidak sesuai');
  const file='/root/sim-spk-deploy.py';
  const entry='restrict,command="/usr/bin/python3 -I '+file+'" '+pub;
  const command=[
    'set -eu','umask 077','mkdir -p /root/.ssh',
    'printf %s '+payload+' | base64 -d > '+file+'.tmp',
    'mv '+file+'.tmp '+file,
    'auth=/root/.ssh/authorized_keys','touch "$auth"',
    "grep -qxF '"+entry+"' \"$auth\" || printf '\\n%s\\n' '"+entry+"' >> \"$auth\""
  ].join('; ');
  run(bin('ssh'),[...ssh,host,'printf %s '+Buffer.from(command).toString('base64')+' | base64 -d | bash']);
  fs.writeFileSync(key+'.installed',payload);
  console.log('Setup selesai. Jalankan UPDATE-VPS.bat.');
}
function deploy(dry) {
  if (fs.existsSync(key+'.installed')) {
    check(fs.readFileSync(key+'.installed','utf8')===payload,'Skrip server berubah. Jalankan SETUP-SSH.bat ulang.');
  }
  check(git('branch','--show-current')==='main','Gunakan branch main');
  for (const flag of [[],['--push']]) {
    check(git('remote','get-url',...flag,'origin').toLowerCase()==='https://github.com/aldimas150/sim-spk.git','Origin tidak sesuai');
  }
  check(!git('diff','--cached','--name-only'),'Ada file staged. Periksa git status dahulu.');
  const files = () => split(git('ls-files','-z','--modified','--others','--exclude-standard','--','.'))
    .filter(f=>!['uji-spk.py','alih-spk.py','migrasi-spk.py'].includes(f));
  const changed = [...new Set(files())];
  for (const file of changed) {
    check(allowed(file),'Periksa manual file di luar daftar deploy: '+file);
    if (!fs.existsSync(file)) continue;
    check(fs.lstatSync(file).isFile(),'File tidak biasa: '+file);
    if (!/\.(png|webp|jpg|ico|woff2)$/i.test(file)) {
      check(!/-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:PGPASSWORD|SESSION_SECRET|DB_PASSWORD)\s*=\s*['"]?[\w+/=-]{10,}/.test(fs.readFileSync(file,'utf8')),'Kemungkinan rahasia di '+file);
    }
  }
  console.log('Perubahan:',changed.join(', ')||'tidak ada');
  const remote = git('ls-remote','--exit-code','origin','refs/heads/main').split(/\s/)[0];
  const head = git('rev-parse','HEAD');
  git('merge-base','--is-ancestor',remote,head);
  const pending = split(git('diff','--name-only','--relative','-z',remote,head,'--','.'));
  check(pending.every(allowed) && !git('diff','--name-only',remote,head,'--',':(top,exclude)sim-spk-next/**'), 'Ada commit lokal di luar cakupan deploy.');
  const snapshot = () => JSON.stringify(files().map(f=>[f,fs.existsSync(f)?git('hash-object','--',f):null]));
  const start = snapshot();
  run(process.execPath,['--test',...fs.readdirSync('tests').filter(f=>f.endsWith('.test.js')).map(f=>'tests/'+f)]);
  run(process.execPath,['node_modules/next/dist/bin/next','build']);
  check(snapshot()===start && git('rev-parse','HEAD')===head && !git('diff','--cached','--name-only'),'File berubah saat tes. Jalankan ulang.');
  if (dry) return console.log('UJI LOKAL BERHASIL. Tidak ada commit, push, atau deploy.');
  if (changed.length) {
    run('git',['add','--',...changed]);
    if (git('diff','--cached','--name-only')) run('git',['commit','-m','Update SIM-SPK '+new Date().toISOString(),'--only','--',...changed]);
  }
  const sha = git('rev-parse','HEAD');
  if (sha!==remote) run('git',['push','origin',sha+':refs/heads/main']);
  console.log('GitHub main:',sha,'- memulai deploy VPS');
  if (fs.existsSync(key+'.installed')) {
    run(bin('ssh'),[...ssh,'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-i',key,host,sha]);
  } else {
    run(bin('ssh'),[...ssh,host,'printf %s '+payload+' | base64 -d | python3 -I - '+sha]);
  }
}
try {
  const mode=process.argv[2];
  check([undefined,'--setup','--check'].includes(mode),'Opsi tidak dikenal');
  if (mode==='--setup') setup();
  else deploy(mode==='--check');
} catch (error) {
  console.error(error.message);
  process.exitCode=1;
}
