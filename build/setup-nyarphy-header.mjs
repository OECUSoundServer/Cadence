/**
 * にゃーふぃーの法則 共通ヘッダー移行ツール
 * デフォルトは確認のみ。--applyで生成マーカーとページ設定を追加する。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = path.join(root, 'build/components.json');
const id = 'nyarphy/header';
const begin = '<!-- BEGIN GENERATED: ' + id + ' -->';
const end = '<!-- END GENERATED: ' + id + ' -->';

/** 元のヘッダーの構造を確認する。行間・コメント・自己終了タグの差は無視する。 */
function fingerprint(html) {
    const normalized = html.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ')
        .replace(/\s*\/?>/g, '>').replace(/>\s+</g, '><').trim();
    return createHash('sha256').update(normalized).digest('hex');
}

try {
    const args = process.argv.slice(2);
    if (args.length > 1 || args.some(arg => arg !== '--apply')) {
        throw new Error('使用方法: node build/setup-nyarphy-header.mjs [--apply]');
    }
    const apply = args.includes('--apply');
    const configOriginal = fs.readFileSync(configPath, 'utf8');
    const config = JSON.parse(configOriginal.replace(/^\uFEFF/, ''));
    if (!Array.isArray(config.components?.['nyarphy/footer']?.pages)) {
        throw new Error('先にv0.5のフッター移行を完了してください');
    }
    config.components[id] ??= {
        template: 'nyarphy/header.html',
        defaults: { homeAnchor: '', worksTarget: 'works/index.html', worksCurrent: 'false' },
        pages: []
    };
    const spec = config.components[id];
    if (!Array.isArray(spec.pages)) throw new Error('nyarphy/header設定が不正です');
    const candidates = JSON.parse(fs.readFileSync(path.join(root, 'build/nyarphy-header-pages.json'), 'utf8'));
    const changes = [];
    let registered = 0;
    let skipped = 0;

    for (const entry of candidates) {
        try {
            const file = path.resolve(root, entry.path);
            const relative = path.relative(path.join(root, 'nyarphy'), file);
            if (relative.startsWith('..') || path.isAbsolute(relative) || path.extname(file) !== '.html') {
                throw new Error('不正な対象パス');
            }
            const original = fs.readFileSync(file, 'utf8');
            const starts = original.split(begin).length - 1;
            const ends = original.split(end).length - 1;
            const exists = spec.pages.some(item => (typeof item === 'string' ? item : item.path) === entry.path);
            if (exists || starts || ends) {
                if (exists && starts === 1 && ends === 1 && original.indexOf(begin) < original.indexOf(end)) {
                    registered++;
                    continue;
                }
                throw new Error('既存の登録と生成マーカーが不一致');
            }
            const matches = [...original.matchAll(/^([ \t]*)<header class="site-header">[\s\S]*?<\/header>/gm)];
            if (matches.length !== 1) throw new Error('ヘッダーを一意に検出できません');
            const m = matches[0];
            if (fingerprint(m[0]) !== entry.original) throw new Error('既存ヘッダーの構造が変更されています');
            if (original.slice(m.index + m[0].length).split('\n', 1)[0].trim()) {
                throw new Error('ヘッダーの終了タグ行に別の記述があります');
            }
            const nl = original.includes('\r\n') ? '\r\n' : '\n';
            const region = m[1] + begin + nl + m[0] + nl + m[1] + end;
            changes.push({ file, original, html: original.slice(0, m.index) + region + original.slice(m.index + m[0].length) });
            spec.pages.push(entry.values ? { path: entry.path, values: entry.values } : entry.path);
            console.log((apply ? '[登録]' : '[登録予定]') + ' ' + entry.path);
        } catch (error) {
            skipped++;
            console.warn('[スキップ] ' + entry.path + ': ' + error.message);
        }
    }

    if (apply && changes.length) {
        if (fs.readFileSync(configPath, 'utf8') !== configOriginal) throw new Error('処理中に設定が変更されました');
        for (const item of changes) {
            if (fs.readFileSync(item.file, 'utf8') !== item.original) throw new Error('処理中にページが変更されました: ' + item.file);
        }
        for (const item of changes) fs.writeFileSync(item.file, item.html, 'utf8');
        // 自動ビルドの監視を最後に発火させる。
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
    }
    console.log((apply ? '登録結果' : '確認結果（変更なし）') + ': ' + changes.length + ' / 登録済み ' + registered + ' / スキップ ' + skipped);
    if (!apply) console.log('問題なければ --apply を付けて再実行してください。');
} catch (error) {
    console.error('[エラー] ' + error.message);
    process.exitCode = 1;
}
