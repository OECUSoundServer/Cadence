/**
 * Phase 1-3 標準ページの一括移行
 * デフォルトは確認のみ。--apply を付けると生成マーカー・設定を追加する。
 * 元の標準構造から異なる部分は自動変更しない。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = path.join(root, 'build/components.json');
const baseUrl = 'https://oecusoundserver.github.io/Cadence/';
const headerId = 'cadence/header';
const footerId = 'cadence/footer';

// 添付時点の標準ナビゲーション。移行可否の比較専用であり、ビルドには使用しない。
const links = [
    ['cadence.html', 'トップページ'],
    ['about/index.html', 'サークルについて'],
    ['portfolio/index.html', '作品'],
    ['event/index.html', 'イベント'],
    ['special/bosyu.html', '募集'],
    ['link.html', 'リンク'],
    ['Other/index.html', 'その他']
];
const nav = '<ul>' + links.map(([url, text]) =>
    '<li><a href="' + baseUrl + url + '">' + text + '</a></li>').join('') + '</ul>';
const originalHeader = '<header class="header"><div class="logo"><a href="#"><p><a href="' + baseUrl
    + 'cadence.html"><img src="' + baseUrl + 'img/yellow.png" alt="Cadence_Icon" class="logo"></a></p></a></div>'
    + '<div id="hamburger"><div class="icon"><span></span><span></span><span></span></div></div>'
    + '<nav class="nav sm">' + nav + '</nav><nav class="nav pc">' + nav + '</nav></header>';
const standardFooter = '<footer id="footer" class="dark"><div id="copyrights"><div class="container clearfix">'
    + '<div class="Two-column"><div class="left"><div class="col_half"> &copy; <span id="year-range"></span> Cadence<br>'
    + '<a href="LINK">About This Circle</a></div></div><div class="right"><div id="share-buttons" class="share-bar"'
    + ' data-hashtags="TAGS" data-share-title="TITLE"></div></div></div></div></div></footer>';

/** 既存の書式差・コメント・自己終了タグの差を吸収する。 */
function normalize(html) {
    return html.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ')
        .replace(/\s*\/?>/g, '>').replace(/>\s+</g, '><').trim();
}

/** HTMLの基本文字参照をデコードし、未知の名前付き文字参照は手動移行に回す。 */
function decode(value) {
    if (/&(?!(?:amp|quot|apos|lt|gt|#\d+|#x[\da-fA-F]+);)[a-zA-Z\d]+;/.test(value)) {
        throw new Error('特殊なHTML文字参照を含む設定値');
    }
    return value.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[\da-fA-F]+);/g, token => {
        const known = { '&amp;':'&', '&quot;':'"', '&apos;':"'", '&lt;':'<', '&gt;':'>' };
        if (Object.hasOwn(known, token)) return known[token];
        const hex = token.startsWith('&#x');
        return String.fromCodePoint(Number.parseInt(token.slice(hex ? 3 : 2, -1), hex ? 16 : 10));
    });
}

/** 標準部品かどうか検証し、必要なページ別設定を返す。 */
function validate(id, markup, page, html) {
    if (id === headerId) {
        if (normalize(markup) !== normalize(originalHeader)) throw new Error('標準ヘッダーとは異なる構造');
        return null;
    }
    const title = markup.match(/\bdata-share-title="([^"]*)"/);
    const tags = markup.match(/\bdata-hashtags="([^"]*)"/);
    const href = markup.match(/<a href="([^"]*)">About This Circle<\/a>/);
    if (!title || !tags || !href) throw new Error('共有設定またはリンクが標準と異なる');
    if (new URL(href[1], new URL(page, baseUrl)).href !== baseUrl + 'about/index.html') {
        throw new Error('フッターのリンク先が異なる');
    }
    const normalized = normalize(markup
        .replace(/data-share-title="[^"]*"/, 'data-share-title="TITLE"')
        .replace(/data-hashtags="[^"]*"/, 'data-hashtags="TAGS"')
        .replace(/href="[^"]*">About This Circle/, 'href="LINK">About This Circle'));
    if (normalized !== normalize(standardFooter)) throw new Error('標準フッターとは異なる構造');
    if (!/<script\b[^>]*\bsrc=["'][^"']*\byear\.js["']/i.test(html)) {
        throw new Error('年号更新用のyear.jsが見つからない');
    }
    return { hashtags: decode(tags[1]), shareTitle: decode(title[1]) };
}

/** 指定部品を現在のHTMLに登録する。ページ固有のコードは変更しない。 */
function adopt(html, id, page, config) {
    const spec = config.components[id];
    const begin = '<!-- BEGIN GENERATED: ' + id + ' -->';
    const end = '<!-- END GENERATED: ' + id + ' -->';
    const registered = spec.pages.some(entry => (typeof entry === 'string' ? entry : entry.path) === page);
    const starts = html.split(begin).length - 1;
    const ends = html.split(end).length - 1;
    if (registered || starts || ends) {
        if (registered && starts === 1 && ends === 1 && html.indexOf(begin) < html.indexOf(end)) {
            return { html, status: 'registered' };
        }
        throw new Error('設定と生成マーカーの状態が不一致');
    }
    const regex = id === headerId
        ? /^([ \t]*)<header class="header">[\s\S]*?<\/header>/gm
        : /^([ \t]*)<footer id="footer" class="dark">[\s\S]*?<\/footer>/gm;
    const matches = [...html.matchAll(regex)];
    if (matches.length !== 1) throw new Error('対象のHTMLを一意に検出できない');
    const match = matches[0];
    const values = validate(id, match[0], page, html);
    const lineEnd = html.indexOf('\n', match.index + match[0].length);
    const trailing = html.slice(match.index + match[0].length, lineEnd < 0 ? undefined : lineEnd);
    if (trailing.trim()) throw new Error('閉じタグと同じ行に別の記述がある');
    const nl = html.includes('\r\n') ? '\r\n' : '\n';
    const region = match[1] + begin + nl + match[0] + nl + match[1] + end;
    // 個別設定を明示して既存のタイトル・ハッシュタグを保持する。
    spec.pages.push(values === null ? page : { path: page, values });
    return { html: html.slice(0, match.index) + region + html.slice(match.index + match[0].length), status: 'added' };
}

try {
    const args = process.argv.slice(2);
    if (args.length > 1 || args.some(arg => arg !== '--apply')) {
        throw new Error('使用方法: node build/adopt-standard-pages.mjs [--apply]');
    }
    const apply = args.includes('--apply');
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));
    if (![headerId, footerId].every(id => Array.isArray(config.components?.[id]?.pages))) {
        throw new Error('先にv0.2のフッター初回移行を完了してください。');
    }
    const candidates = JSON.parse(fs.readFileSync(path.join(root, 'build/adopt-standard-pages.json'), 'utf8'));
    const changes = [];
    const summary = { header: 0, footer: 0, registered: 0, skipped: 0, deferred: 0 };
    for (const target of candidates) {
        const file = path.resolve(root, target.path);
        const relative = path.relative(root, file);
        if (relative.startsWith('..') || path.isAbsolute(relative) || path.extname(file) !== '.html') {
            throw new Error('不正な対象パス: ' + target.path);
        }
        if (!fs.existsSync(file)) {
            console.log('[対象なし] ' + target.path);
            summary.skipped++;
            continue;
        }
        const original = fs.readFileSync(file, 'utf8');
        let html = original;
        for (const [key, id] of [['header', headerId], ['footer', footerId]]) {
            if (!target[key]) {
                console.log('[対象外] ' + target.path + ' / ' + key + '（別形式）');
                summary.deferred++;
                continue;
            }
            try {
                const result = adopt(html, id, target.path, config);
                html = result.html;
                if (result.status === 'registered') summary.registered++;
                else {
                    summary[key]++;
                    console.log((apply ? '[登録] ' : '[登録予定] ') + target.path + ' / ' + key);
                }
            } catch (error) {
                console.warn('[スキップ] ' + target.path + ' / ' + key + ': ' + error.message);
                summary.skipped++;
            }
        }
        if (html !== original) changes.push({ file, original, html });
    }
    if (apply && changes.length) {
        // 監視側が先にHTMLを生成しないように、最後に設定ファイルを書き込む。
        for (const change of changes) {
            if (fs.readFileSync(change.file, 'utf8') !== change.original) {
                throw new Error('処理中に対象ページが編集されました: ' + change.file);
            }
        }
        for (const change of changes) fs.writeFileSync(change.file, change.html, 'utf8');
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
    }
    console.log('\n' + (apply ? '移行結果' : '確認結果（変更なし）') + ': ヘッダー ' + summary.header
        + ' / フッター ' + summary.footer + ' / 既登録 ' + summary.registered
        + ' / 対象外 ' + summary.deferred + ' / スキップ ' + summary.skipped);
    console.log(apply ? '設定を更新しました。次回ビルドで反映されます。' : '問題なければ --apply を付けて実行してください。');
} catch (error) {
    console.error('[エラー] ' + error.message);
    process.exitCode = 1;
}
