import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { isIPv4 } from 'node:net'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ip = process.argv[2]
if (!isIPv4(ip ?? '')) {
  console.error('Укажите IPv4 ноутбука из ipconfig: npm run cert:lan -- 192.168.1.10')
  process.exit(1)
}

const directory = fileURLToPath(new URL('../.certs/', import.meta.url))
mkdirSync(directory, { recursive: true })
const gitOpenSSL = join(process.env.ProgramFiles || 'C:/Program Files', 'Git/usr/bin/openssl.exe')
const executable = process.platform === 'win32' && existsSync(gitOpenSSL) ? gitOpenSSL : 'openssl'
const openssl = (...args) => execFileSync(executable, args, { cwd: directory, stdio: 'inherit' })

if (!existsSync(join(directory, 'ca.pem')) || !existsSync(join(directory, 'ca-key.pem'))) {
  openssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1825',
    '-subj', '/CN=TCO Tracker Local CA',
    '-addext', 'basicConstraints=critical,CA:TRUE,pathlen:0',
    '-addext', 'keyUsage=critical,keyCertSign,cRLSign',
    '-keyout', 'ca-key.pem', '-out', 'ca.pem')
}

writeFileSync(join(directory, 'server.ext'), [
  'basicConstraints=critical,CA:FALSE',
  'keyUsage=critical,digitalSignature,keyEncipherment',
  'extendedKeyUsage=serverAuth',
  `subjectAltName=DNS:localhost,IP:127.0.0.1,IP:${ip}`,
].join('\n') + '\n')

try {
  openssl('req', '-new', '-newkey', 'rsa:2048', '-nodes', '-subj', '/CN=TCO Tracker LAN',
    '-keyout', 'key.pem', '-out', 'server.csr')
  openssl('x509', '-req', '-in', 'server.csr', '-CA', 'ca.pem', '-CAkey', 'ca-key.pem',
    '-CAcreateserial', '-days', '365', '-sha256', '-extfile', 'server.ext', '-out', 'cert.pem')
} finally {
  rmSync(join(directory, 'server.csr'), { force: true })
  rmSync(join(directory, 'server.ext'), { force: true })
}

console.log(`Адрес для телефона: https://${ip}:3000`)
openssl('x509', '-in', 'ca.pem', '-outform', 'DER', '-out', 'tco-lan-ca.cer')
console.log('Публичный сертификат для импорта в доверенные: .certs/tco-lan-ca.cer')
