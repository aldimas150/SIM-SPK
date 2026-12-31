"""Deploy a verified GitHub main revision. Executed on Ubuntu, never by Next.js."""
import fcntl
import json
import os
import re
import subprocess as sp
import sys
import time
from pathlib import Path
from urllib.request import build_opener, ProxyHandler

repo = Path('/var/www/sim-spk-pg')
initial = repo / 'sim-spk-next'
base = Path('/var/www/sim-spk-releases')
override = Path('/etc/systemd/system/sim-spk-next.service.d/99-release.conf')
unit = 'sim-spk-next'
preview = 'sim-spk-release-test'
user = ['sudo', '-u', 'simspk', '-H', '--']
git = user + ['git', '-C', str(repo)]
http = build_opener(ProxyHandler({}))


def run(*cmd, **kwargs):
    sp.run(cmd, check=True, **kwargs)


def read(*cmd):
    return sp.check_output(cmd, text=True).strip()


def require(ok, reason):
    if not ok:
        raise RuntimeError(reason)


def working_dir():
    return Path(read('systemctl', 'show', unit, '-p', 'WorkingDirectory', '--value'))


def health(port):
    url = 'http://127.0.0.1:' + str(port)
    for _ in range(25):
        try:
            with http.open(url + '/portal', timeout=3) as r:
                if r.status == 200 and r.geturl() == url + '/portal':
                    break
        except OSError:
            pass
        time.sleep(1)
    else:
        raise RuntimeError('Portal tidak siap')
    with http.open(url + '/api/summary', timeout=40) as r:
        data = json.load(r)
    require(data.get('importId') and isinstance(data.get('totals', {}).get('total_spk'), int),
            'API Summary tidak mengembalikan data SPK')
    print('Portal dan Summary OK di port', port, flush=True)


def configure(content):
    if content is None:
        override.unlink(missing_ok=True)
    else:
        tmp = override.with_suffix('.new')
        tmp.write_bytes(content)
        tmp.replace(override)
    run('systemctl', 'daemon-reload')


def activate(path):
    previous = override.read_bytes() if override.exists() else None
    try:
        configure(f'[Service]\nWorkingDirectory={path}\n'.encode())
        require(working_dir() == path, 'WorkingDirectory tidak sesuai')
        run('systemctl', 'restart', unit)
        health(3301)
        run('systemctl', 'is-active', '--quiet', unit)
    except BaseException:
        print('Gagal. Mengembalikan versi sebelumnya.', flush=True)
        configure(previous)
        run('systemctl', 'reset-failed', unit)
        run('systemctl', 'restart', unit)
        health(3301)
        print('Versi sebelumnya aktif kembali.', flush=True)
        raise


def deploy(sha):
    require(re.fullmatch('[0-9a-f]{40}', sha), 'Commit tidak valid')
    lock = open('/run/lock/sim-spk-release.lock', 'a')
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    current = working_dir()
    require(current == initial or (current.parent == base and
            re.fullmatch('[0-9a-f]{40}-[0-9]+', current.name)), 'Folder aktif tidak dikenal')
    require((current / '.env.local').is_file(), 'Konfigurasi produksi tidak ada')
    require(read(*git, 'remote', 'get-url', 'origin').lower().removesuffix('.git')
            == 'https://github.com/aldimas150/sim-spk', 'Origin VPS tidak sesuai')
    run(*git, 'fetch', 'origin', 'main')
    require(read(*git, 'rev-parse', 'FETCH_HEAD') == sha, 'Main telah berubah')
    old = read(*git, 'rev-parse', 'HEAD') if current == initial else current.name[:40]
    run(*git, 'merge-base', '--is-ancestor', old, sha)
    run(*git, 'diff', '--exit-code', '--quiet', old, sha, '--',
        'sim-spk-next/database', 'sim-spk-next/.env.example')
    if current != initial and old == sha:
        health(3301)
        print('Versi ini sudah aktif.')
        return
    base.mkdir(mode=0o755, exist_ok=True)
    fs = os.statvfs(base)
    require(fs.f_bavail * fs.f_frsize > 3 * 1024**3, 'Ruang disk kurang dari 3 GiB')
    path = base / f'{sha}-{time.time_ns()}'
    run('install', '-d', '-o', 'simspk', '-g', 'simspk', '-m', '750', str(path))
    # All repository content and lifecycle scripts are handled as the application user.
    run(*user, 'bash', '-o', 'pipefail', '-c',
        'git -C "$1" archive "$2:sim-spk-next" | tar -xf - -C "$3"',
        'deploy', str(repo), sha, str(path))
    run(*user, 'npm', 'ci', '--no-audit', '--no-fund', cwd=path)
    run(*user, 'install', '-m', '600', str(current / '.env.local'), '.env.local', cwd=path)
    run(*user, 'npm', 'run', 'build', cwd=path)
    run('systemd-run', '--collect', '--unit='+preview, '--uid=simspk',
        '--working-directory='+str(path), '/usr/bin/npm', 'run', 'start',
        '--', '--hostname', '127.0.0.1', '--port', '3302')
    try:
        health(3302)
        run('systemctl', 'is-active', '--quiet', preview)
    finally:
        sp.run(['systemctl', 'stop', preview])
    require(working_dir() == current, 'Service berubah saat build')
    override.parent.mkdir(exist_ok=True)
    activate(path)
    print('DEPLOY BERHASIL', sha[:10], path)


if __name__ == '__main__':
    deploy(sys.argv[1] if len(sys.argv) == 2 else os.environ.get('SSH_ORIGINAL_COMMAND', ''))
