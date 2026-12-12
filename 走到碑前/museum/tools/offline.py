"""Build or verify the complete offline gallery. Requires Python 3.8+ and Node.js to build."""
import argparse
import csv
import hashlib
from io import BytesIO
import json
import os
import re
from pathlib import Path, PurePosixPath
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[2]
TOOLS = Path(__file__).resolve().parent
ENTRY = 'Walk_into_the_Calligraphy_Gallery.html'
PREFIX = '走到碑前/'
MANIFEST = '离线文件清单.json'
CHUNK = 1024 * 1024


def role(name):
    if name.startswith('馆藏图档/原始档/'):
        return '原始图档与出处'
    if name.startswith('馆藏图档/') and not name.endswith('.csv'):
        return '高清阅读'
    if name == ENTRY or name.startswith('museum/'):
        return '展厅运行'
    return '馆藏与说明'


def zip_info(name):
    info = zipfile.ZipInfo(PREFIX + name, date_time=(1980, 1, 1, 0, 0, 0))
    info.create_system = 3
    info.external_attr = 0o100644 << 16
    compressed = {'.webp', '.png', '.jpg', '.jpeg', '.pdf'}
    info.compress_type = zipfile.ZIP_STORED if Path(name).suffix.lower() in compressed else zipfile.ZIP_DEFLATED
    return info


def transfer(reader, writer=None):
    digest = hashlib.sha256()
    count = 0
    while True:
        block = reader.read(CHUNK)
        if not block:
            return count, digest.hexdigest()
        digest.update(block)
        count += len(block)
        if writer is not None:
            writer.write(block)


def catalogue_files(core):
    folder = ROOT / '馆藏图档'
    with (folder / '图源清单.csv').open(encoding='utf-8-sig', newline='') as stream:
        for row in csv.DictReader(stream):
            for entry in [row['目录内路径'], *row['本机母档'].splitlines()]:
                path = PurePosixPath(entry)
                if path.is_absolute() or not path.parts or '..' in path.parts:
                    raise ValueError('图源清单中的无效路径 ' + entry)
                if core and path.parts[0] == '原始档':
                    continue
                if not (folder / path).is_file():
                    raise FileNotFoundError('图源清单缺少文件 ' + entry)
                yield '馆藏图档/' + str(path)


def build(destination, core):
    command = ['node', str(TOOLS / 'runtime-files.cjs')]
    if core:
        command.append('--core')
    listing = subprocess.check_output(command, encoding='utf-8')
    files = set(json.loads(listing)) | set(catalogue_files(core))
    records = []
    with zipfile.ZipFile(destination, 'w', allowZip64=True) as archive:
        for name in sorted(files):
            source = ROOT / name
            if name == ENTRY:
                # A clean core package omits the optional original PDFs and full source scans.
                attribute = 'absent' if core else 'present'
                markup, tags = re.subn(r'<html\b([^>]*)>', rf'<html\1 data-originals="{attribute}">',
                                       source.read_text(encoding='utf-8'), count=1)
                if tags != 1:
                    raise ValueError('找不到入口页面的 html 元素')
                stream = BytesIO(markup.encode('utf-8'))
            else:
                stream = source.open('rb')
            with stream as reader, archive.open(zip_info(name), 'w') as writer:
                size, checksum = transfer(reader, writer)
            records.append({'path': name, 'bytes': size, 'sha256': checksum, 'role': role(name)})
        manifest = {'format': 1, 'profile': 'core' if core else 'full', 'entry': ENTRY, 'files': records}
        archive.writestr(zip_info(MANIFEST), json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')


def verify(archive_path, extracted):
    with zipfile.ZipFile(archive_path) as archive:
        info = json.loads(archive.read(PREFIX + MANIFEST))
        files = info['files']
        names = [record['path'] for record in files]
        if info['format'] != 1 or info['entry'] != ENTRY or ENTRY not in names or len(names) != len(set(names)):
            raise ValueError('离线文件清单错误')
        expected = sorted([PREFIX+name for name in names]+[PREFIX+MANIFEST])
        if sorted(archive.namelist()) != expected:
            raise ValueError('压缩包与文件清单不一致')
        for record in files:
            name = record['path']
            relative = PurePosixPath(name)
            if relative.is_absolute() or '..' in relative.parts or str(relative) != name or '\\' in name:
                raise ValueError('无效的相对路径 ' + name)
            with archive.open(PREFIX+name) as reader:
                if extracted:
                    target = extracted / name
                    target.parent.mkdir(parents=True, exist_ok=True)
                    with target.open('xb') as writer:
                        size, checksum = transfer(reader, writer)
                else:
                    size, checksum = transfer(reader)
            if size != record['bytes'] or checksum != record['sha256']:
                raise ValueError('文件校验失败 ' + name)
        return len(files)


def check(archive_path, browser):
    if not browser:
        return verify(archive_path, None)
    with tempfile.TemporaryDirectory(prefix='beiqian-offline-') as folder:
        extracted = Path(folder)
        count = verify(archive_path, extracted)
        subprocess.run(['node', str(TOOLS/'test-offline.cjs'), str(extracted/ENTRY)], check=True)
        # Older packages predate passage navigation and retain their original smoke test.
        if 'museum/passage-comparison.js' in (extracted/ENTRY).read_text(encoding='utf-8'):
            for script in ['catalogue-browser.cjs', 'passage-browser.cjs', 'passage-comparison-browser.cjs']:
                subprocess.run(['node', str(ROOT/'tests'/script), str(extracted)], check=True)
        return count


def main():
    parser = argparse.ArgumentParser(description='打包或校验走到碑前的完整离线展馆')
    parser.add_argument('archive', type=Path, help='输出 ZIP 路径，或待校验的 ZIP')
    parser.add_argument('--core', action='store_true', help='只包含可运行展馆和高清阅读图，省略原始影像与 PDF')
    parser.add_argument('--verify', action='store_true', help='逐文件核对现有 ZIP 的 SHA-256')
    parser.add_argument('--browser', action='store_true', help='解压到空目录，使用 Playwright 离线验收 Chrome')
    args = parser.parse_args()
    dest = args.archive.expanduser().resolve()
    if args.verify:
        count = check(dest, args.browser)
    else:
        dest.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=dest.parent, prefix='.beiqian-package-') as temp:
            candidate = Path(temp)/'offline.zip'
            build(candidate, args.core)
            count = check(candidate, args.browser)
            os.replace(candidate, dest)
    print(f'{dest}  ·  已核对 {count} 个文件  ·  {dest.stat().st_size:,} 字节')


if __name__ == '__main__':
    main()
