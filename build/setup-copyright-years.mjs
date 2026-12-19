/**
 * 年号表記の初回設定。引数なしで確認、--applyで適用。
 * 既存の共通部品の年号部分と不足するscriptタグだけを更新する。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'build/components.json'), 'utf8').replace(/^\uFEFF/, ''));
const changes = new Map();

/** ファイルの現在の内容を取り込み、すべての検証が済むまで書き込まない。 */
function edit(relative, transform) {
    const file = path.resolve(root, relative);
    const resolved = path.relative(root, file);
    if (resolved.startsWith('..') || path.isAbsolute(resolved)) throw new Error('不正なパス: ' + relative);
    const original = fs.readFileSync(file, 'utf8');
    const current = changes.get(file)?.result ?? original;
    changes.set(file, { relative, original, result: transform(current) });
}

/** 一意の既存要素を更新する。想定外の変更は勝手に上書きしない。 */
function replaceOnce(html, regex, replacement, label) {
    if (html.includes(replacement)) return html;
    if ([...html.matchAll(regex)].length !== 1) throw new Error('年号の挿入位置を特定できません: ' + label);
    return html.replace(regex, replacement);
}

/** 年号スクリプトをページ末尾に追加する。重複は追加しない。 */
function addYearScript(html, relative) {
    if (/<script\b[^>]*\bsrc\s*=\s*["'][^"']*\byear\.js(?:[?#][^"']*)?["']/i.test(html)) return html;
    const matches = [...html.matchAll(/^([\t ]*)<\/body>[\t ]*\r?$/gmi)];
    if (matches.length !== 1) throw new Error('閉じタグを特定できません: ' + relative);
    const m = matches[0];
    const prefix = path.posix.relative(path.posix.dirname(relative), '.') || '.';
    const nl = html.includes('\r\n') ? '\r\n' : '\n';
    return html.slice(0, m.index) + m[1] + '    <script src="' + prefix + '/js/year.js"></script>' + nl + html.slice(m.index);
}

try {
    const args = process.argv.slice(2);
    if (args.length > 1 || args.some(arg => arg !== '--apply')) throw new Error('使用方法: node build/setup-copyright-years.mjs [--apply]');
    const apply = args.includes('--apply');
    const cadence = config.components?.['cadence/footer'];
    const nyarphy = config.components?.['nyarphy/footer'];
    if (!cadence || !Array.isArray(nyarphy?.pages) || !nyarphy.pages.length) {
        throw new Error('先にv0.5でにゃーふぃーのフッターを登録してください');
    }

    // Cadenceは既存IDを残し、開始年を明示する。
    edit('components/' + cadence.template, html =>
        replaceOnce(html, /<span id="year-range"\s*><\/span>/g,
            '<span id="year-range" class="copyright-year" data-start-year="2022">2022</span>', cadence.template));
    // にゃーふぃーは2027年開始。既存のサイト名・small要素を保持する。
    edit('components/' + nyarphy.template, html =>
        replaceOnce(html, /<small>\s*&copy;\s*にゃーふぃーの法則\s*<\/small>/g,
            '<small>&copy; <span class="copyright-year" data-start-year="2027">2027</span> にゃーふぃーの法則</small>', nyarphy.template));
    for (const entry of nyarphy.pages) {
        const page = typeof entry === 'string' ? entry : entry.path;
        edit(page, html => addYearScript(html, page));
    }

    // ポータルはデザインをそのまま維持し、共通表記に年号だけを追加する。
    edit('index.html', html => {
        const year = '&copy; <span class="copyright-year" data-start-year="2022">2022</span> Cadence / にゃーふぃーの法則';
        const footer = /<footer class="site-footer">[\s\S]*?<\/footer>/g;
        if ([...html.matchAll(footer)].length !== 1) throw new Error('ポータルのフッターを一意に検出できません');
        const result = html.replace(footer, part =>
            replaceOnce(part, /&copy;\s*Cadence\s*\/\s*にゃーふぃーの法則/g, year, 'ポータル'));
        return addYearScript(result, 'index.html');
    });

    const updates = [...changes.entries()].filter(([, state]) => state.original !== state.result);
    for (const [, state] of updates) console.log((apply ? '[更新]' : '[更新予定]') + ' ' + state.relative);
    if (apply) {
        for (const [file, state] of updates) {
            if (fs.readFileSync(file, 'utf8') !== state.original) throw new Error('処理中にファイルが変更されました: ' + state.relative);
        }
        // ページへ先にスクリプトを追加し、共通部品の変更は最後に行う。
        updates.sort((a, b) => Number(a[1].relative.startsWith('components/')) - Number(b[1].relative.startsWith('components/')));
        for (const [file, state] of updates) fs.writeFileSync(file, state.result, 'utf8');
    }
    console.log((apply ? '更新' : '変更予定') + ': ' + updates.length + ' ファイル');
} catch (error) {
    console.error('[エラー] ' + error.message);
    process.exitCode = 1;
}
