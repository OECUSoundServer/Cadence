/**
 * Phase 1-2 試作用の初回移行スクリプト。
 * 対象3ページの既存フッターに生成マーカーを挿入し、設定を登録する。
 * ページ本文や既存ヘッダー設定を上書きしない。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = path.join(siteDir, 'build/components.json');
const id = 'cadence/footer';
const targets = ['cadence.html', 'about/index.html', 'lyrics/l.html'];
const begin = '<!-- BEGIN GENERATED: ' + id + ' -->';
const end = '<!-- END GENERATED: ' + id + ' -->';

/** HTML属性に含まれる基本的な文字参照を元の文字列に戻す。 */
function decodeAttribute(value) {
    return value.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[\da-fA-F]+);/g, entity => {
        const known = { '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>' };
        if (Object.hasOwn(known, entity)) return known[entity];
        const hexadecimal = entity.startsWith('&#x');
        const codePoint = Number.parseInt(entity.slice(hexadecimal ? 3 : 2, -1), hexadecimal ? 16 : 10);
        return String.fromCodePoint(codePoint);
    });
}

/** HTML構造の同等性を比較するため、コメントと書式差だけを除外する。 */
function normalize(html) {
    return html.replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<br\s*\/?\s*>/g, '<br>')
        .replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
}

try {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));
    if (!config.components || !config.components['cadence/header']) {
        throw new Error('先に v0.1 を導入してください。');
    }
    if (Object.hasOwn(config.components, id)) {
        // 正常に移行済みの場合は何もしない。設定は利用者の編集を優先する。
        if (targets.every(page => {
            const html = fs.readFileSync(path.join(siteDir, page), 'utf8');
            return html.split(begin).length === 2 && html.split(end).length === 2;
        })) {
            console.log('すでにフッターを登録済みです。ビルドを実行してください。');
            process.exit(0);
        }
        throw new Error('フッター登録済みですがマーカーが不足しています。手動で確認してください。');
    }
    const updates = [];
    const entries = [];
    const template = fs.readFileSync(path.join(siteDir, 'components/cadence/footer.html'), 'utf8');
    for (const page of targets) {
        const file = path.join(siteDir, page);
        const original = fs.readFileSync(file, 'utf8');
        if (original.includes(begin) || original.includes(end)) {
            throw new Error(page + ': 未登録のフッターマーカーが存在します。');
        }
        const matches = [...original.matchAll(/^([ \t]*)<footer id="footer" class="dark">[\s\S]*?<\/footer>/gm)];
        if (matches.length !== 1) throw new Error(page + ': 既存の標準フッターを一意に検出できません。');
        const match = matches[0];
        const title = match[0].match(/\bdata-share-title="([^"]*)"/);
        const hashtags = match[0].match(/\bdata-hashtags="([^"]*)"/);
        const href = match[0].match(/<a href="([^"]*)">About This Circle<\/a>/);
        if (!title || !hashtags || !href) throw new Error(page + ': 既存設定を取得できません。');
        const expectedHref = path.posix.normalize(path.posix.join(path.posix.dirname(page), href[1]));
        if (expectedHref !== 'about/index.html') throw new Error(page + ': フッターのリンク先が標準と異なります。');
        // 既存のカスタム構造は勝手に上書きしない。
        const expected = template.replace('{{root}}about/index.html', () => href[1])
            .replace('{{value:hashtags}}', () => hashtags[1]).replace('{{value:shareTitle}}', () => title[1]);
        if (normalize(match[0]) !== normalize(expected)) {
            throw new Error(page + ': フッター構造が標準と異なります。内容を確認してから手動移行してください。');
        }
        const values = { shareTitle: decodeAttribute(title[1]) };
        const tags = decodeAttribute(hashtags[1]);
        if (tags !== 'Cadence') values.hashtags = tags;
        entries.push({ path: page, values });
        const nl = original.includes('\r\n') ? '\r\n' : '\n';
        const replacement = match[1] + begin + nl + match[0] + nl + match[1] + end;
        updates.push({ file, html: original.slice(0, match.index) + replacement + original.slice(match.index + match[0].length) });
    }
    config.components[id] = { template: 'cadence/footer.html', defaults: { hashtags: 'Cadence' }, pages: entries };
    // すべての対象が検証できてから書き込む。
    for (const update of updates) fs.writeFileSync(update.file, update.html, 'utf8');
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
    console.log('フッター3ページを登録しました。次にビルドを実行してください。');
} catch (error) {
    console.error('[エラー] ' + error.message);
    process.exitCode = 1;
}
