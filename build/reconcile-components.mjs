/**
 * 共通HTML登録状態の修復ツール（v0.8）
 *
 * 実ファイルを変更する前に、必要なファイルだけ一時コピーへ複製し、
 * 登録漏れの復旧・既存移行処理・ビルド・同期確認をすべて検証する。
 * 引数なし: 確認のみ。--apply: 検証済みの変更を反映する。
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = 'build/components.json';
const manifests = ['build/footer-pages.json', 'build/nyarphy-header-pages.json', 'build/adopt-standard-pages.json'];
const migrations = ['unify-footers.mjs', 'setup-copyright-years.mjs', 'setup-nyarphy-header.mjs'];
const scripts = [...migrations, 'build-components.mjs'];
const expected = { 'cadence/header': 43, 'cadence/footer': 50, 'nyarphy/header': 4, 'nyarphy/footer': 4 };
const original = new Map();
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'cadence-components-'));

/** 更新対象の相対パスがサイトの外を指さないことを確認する。 */
function safePath(base, relative) {
    const file = path.resolve(base, relative);
    const check = path.relative(base, file);
    if (!check || check === '..' || check.startsWith('..' + path.sep) || path.isAbsolute(check)) {
        throw new Error('不正なパス: ' + relative);
    }
    return file;
}

/** 元のバイト列を保持したまま一時ディレクトリにコピーする。 */
function copy(relative) {
    if (original.has(relative)) return;
    const data = fs.readFileSync(safePath(root, relative));
    original.set(relative, data);
    const output = safePath(temp, relative);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, data);
}

/** プロジェクト内のHTMLを収集する。共通部品・開発内部・Gitは除く。 */
function collectHtml(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory() && !entry.name.startsWith('.') && !['node_modules','components','build'].includes(entry.name)) {
            collectHtml(file);
        } else if (entry.isFile() && /\.html$/i.test(entry.name)) {
            copy(path.relative(root, file).split(path.sep).join('/'));
        }
    }
}

/** HTML整形の差を吸収し、構造比較に使う。 */
function normalize(html) {
    return html.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ')
        .replace(/\s*\/?>/g, '>').replace(/>\s+</g, '><').trim();
}

/** 既存の設定値を文字列に戻す。 */
function decode(text) {
    if (/&(?!(?:amp|quot|apos|lt|gt|#\d+|#x[\da-fA-F]+);)[a-zA-Z\d]+;/.test(text)) {
        throw new Error('未対応のHTML文字参照');
    }
    return text.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[\da-fA-F]+);/g, token => {
        const known = { '&amp;':'&', '&quot;':'"', '&apos;':"'", '&lt;':'<', '&gt;':'>' };
        if (Object.hasOwn(known, token)) return known[token];
        const hex = token.startsWith('&#x');
        return String.fromCodePoint(Number.parseInt(token.slice(hex ? 3 : 2, -1), hex ? 16 : 10));
    });
}

const read = relative => fs.readFileSync(safePath(temp, relative), 'utf8').replace(/^\uFEFF/, '');
const readConfig = () => JSON.parse(read(configPath));

/** 登録されていない生成領域を、標準と同等であるものだけ復旧する。 */
function recoverOrphans(config) {
    const spec = config.components['cadence/footer'];
    if (!spec || !Array.isArray(spec.pages)) throw new Error('cadence/footerの設定がありません');
    const allowed = new Set(JSON.parse(read(manifests[0])).filter(x => x.site === 'cadence').map(x => x.path));
    const registered = new Set(spec.pages.map(p => typeof p === 'string' ? p : p.path));
    const template = read('components/' + spec.template);
    let count = 0;

    for (const page of allowed) {
        if (!original.has(page) || registered.has(page)) continue;
        const html = read(page);
        const begin = '<!-- BEGIN GENERATED: cadence/footer -->';
        const end = '<!-- END GENERATED: cadence/footer -->';
        const starts = html.split(begin).length - 1;
        const ends = html.split(end).length - 1;
        if (!starts && !ends) continue;
        if (starts !== 1 || ends !== 1 || html.indexOf(begin) >= html.indexOf(end)) throw new Error(page + ': 生成マーカー不正');
        const region = html.slice(html.indexOf(begin) + begin.length, html.indexOf(end));
        const tags = region.match(/data-hashtags="([^"]*)"/);
        const title = region.match(/data-share-title="([^"]*)"/);
        if (!tags || !title) throw new Error(page + ': 共有設定を復元できません');
        const prefix = path.posix.relative(path.posix.dirname(page), '.') || '.';
        const proposed = template.replaceAll('{{root}}', prefix + '/')
            .replaceAll('{{value:hashtags}}', () => tags[1]).replaceAll('{{value:shareTitle}}', () => title[1]);
        if (normalize(region) !== normalize(proposed)) throw new Error(page + ': 登録漏れのフッター構造が標準と異なります');
        if (!['year.js', 'share.js'].every(name => [...html.matchAll(/<script\b[^>]*src=["']([^"']+)["']/gi)]
            .some(m => m[1].split(/[?#]/)[0].split('/').pop() === name))) {
            throw new Error(page + ': year.jsまたはshare.jsがありません');
        }
        spec.pages.push({ path: page, values: { hashtags: decode(tags[1]), shareTitle: decode(title[1]) } });
        count++;
        console.log('[登録漏れ復旧] ' + page);
    }
    fs.writeFileSync(safePath(temp, configPath), JSON.stringify(config, null, 2) + '\n', 'utf8');
    return count;
}

/** 一時環境内で既存の移行・ビルドを実行する。 */
function run(script, ...args) {
    const result = spawnSync(process.execPath, [safePath(temp, 'build/' + script), ...args], { cwd: temp, encoding: 'utf8' });
    if (result.stdout) console.log(result.stdout.trim());
    if (result.stderr) console.error(result.stderr.trim());
    if (result.error || result.status !== 0) throw new Error(script + ' が失敗しました');
}

/** 登録件数と全生成マーカーの対応を確認し、未登録領域の再発を防ぐ。 */
function audit() {
    const config = readConfig();
    const registered = new Set();
    for (const [id, spec] of Object.entries(config.components)) {
        if (Object.hasOwn(expected, id) && spec.pages.length !== expected[id]) {
            throw new Error(id + ': 登録数 ' + spec.pages.length + ' / 期待値 ' + expected[id]);
        }
        for (const entry of spec.pages) {
            const page = typeof entry === 'string' ? entry : entry.path;
            const key = page + '|' + id;
            if (registered.has(key)) throw new Error('重複登録: ' + key);
            registered.add(key);
        }
    }
    for (const id of Object.keys(expected)) if (!config.components[id]) throw new Error('部品未登録: ' + id);
    const markers = new Set();
    for (const page of original.keys()) {
        if (!page.endsWith('.html') || page.startsWith('components/')) continue;
        const html = read(page);
        const begins = [...html.matchAll(/<!-- BEGIN GENERATED: ([^ ]+) -->/g)].map(m => m[1]);
        const ends = [...html.matchAll(/<!-- END GENERATED: ([^ ]+) -->/g)].map(m => m[1]);
        if (begins.length !== ends.length) throw new Error(page + ': マーカー不足');
        for (const id of begins) {
            const key = page + '|' + id;
            if (markers.has(key) || ends.filter(x => x === id).length !== 1 || !registered.has(key)) {
                throw new Error('生成マーカー不整合: ' + key);
            }
            markers.add(key);
        }
    }
    if (registered.size !== markers.size) throw new Error('登録とマーカーの総数が一致しません');
    console.log('[検証OK] ' + registered.size + ' 組の設定と生成マーカーが一致');
}

try {
    const args = process.argv.slice(2);
    if (args.length > 1 || args.some(x => x !== '--apply')) throw new Error('使用方法: node build/reconcile-components.mjs [--apply]');
    const apply = args.includes('--apply');
    collectHtml(root);
    for (const p of [configPath, ...manifests, ...scripts.map(s => 'build/' + s)]) copy(p);
    // 共通部品はすべてコピーする。部品の追加・編集も現在の内容を使用する。
    function copyComponents(dir) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const file = path.join(dir, entry.name);
            if (entry.isDirectory()) copyComponents(file);
            else if (entry.isFile()) copy(path.relative(root, file).split(path.sep).join('/'));
        }
    }
    copyComponents(path.join(root, 'components'));
    // 依存する現在の年号スクリプトが存在することを確認する。
    if (!fs.existsSync(path.join(root, 'js/year.js'))) throw new Error('js/year.jsがありません');
    const config = readConfig();
    recoverOrphans(config);
    run('unify-footers.mjs', '--apply');
    run('setup-copyright-years.mjs', '--apply');
    run('setup-nyarphy-header.mjs', '--apply');
    run('build-components.mjs');
    run('build-components.mjs', '--check');
    audit();

    const changes = [];
    for (const [relative, data] of original) {
        const updated = fs.readFileSync(safePath(temp, relative));
        if (!data.equals(updated)) changes.push({ relative, data, updated });
    }
    console.log('\n' + (apply ? '反映対象' : '変更予定（実ファイルは未変更）') + ': ' + changes.length + ' ファイル');
    if (apply && changes.length) {
        // プロジェクトが検証中に編集されていないことを確認する。
        for (const change of changes) {
            if (!fs.readFileSync(safePath(root, change.relative)).equals(change.data)) {
                throw new Error('確認中にファイルが変更されました: ' + change.relative);
            }
        }
        // 設定を最後に反映する。監視側が未完成の登録を読まないようにする。
        changes.sort((a, b) => Number(a.relative === configPath) - Number(b.relative === configPath));
        for (const change of changes) fs.writeFileSync(safePath(root, change.relative), change.updated);
        console.log('[反映完了] 共通HTMLの登録・生成を修復しました。');
    } else if (!apply) console.log('問題なければ --apply を付けて実行してください。');
} catch (error) {
    console.error('[エラー] ' + error.message);
    process.exitCode = 1;
} finally {
    fs.rmSync(temp, { recursive: true, force: true });
}
