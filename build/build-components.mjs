/**
 * Cadence 共通HTML部品ビルダー
 *
 * 生成マーカー間のHTMLのみを書き換える。
 * 外部パッケージ不要。Node.js 18以上を想定。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 作業ディレクトリではなくスクリプトの位置からサイトのルートを取得する。
const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const componentDir = path.join(siteDir, 'components');

/** 指定したディレクトリ内のファイルに限定する。 */
function resolveInside(base, relative) {
    if (typeof relative !== 'string' || !relative || path.isAbsolute(relative)) {
        throw new Error('相対パスを指定してください: ' + relative);
    }
    const absolute = path.resolve(base, relative);
    const boundary = path.relative(base, absolute);
    if (!boundary || boundary === '..' || boundary.startsWith('..' + path.sep) || path.isAbsolute(boundary)) {
        throw new Error('許可範囲外のパス: ' + relative);
    }
    return absolute;
}

/**
 * HTML部品を再帰的に展開する。
 * @param {string} templatePath 部品ファイルの絶対パス
 * @param {string} rootPrefix 対象ページからサイトルートへの相対パス
 * @param {Object<string, string>} values ページ固有の部品設定
 * @param {string[]} stack 展開中の部品（循環参照の検出用）
 * @returns {string} 展開済みHTML
 */
function renderTemplate(templatePath, rootPrefix, values, stack = []) {
    if (stack.includes(templatePath)) {
        throw new Error('部品の循環参照: ' + [...stack, templatePath].map(p => path.relative(componentDir, p)).join(' -> '));
    }
    let html = fs.readFileSync(templatePath, 'utf8')
        .replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trimEnd();

    // includeは単独行に記述し、その行のインデントを引き継ぐ。
    html = html.replace(/^([\t ]*)\{\{include:([^{}\r\n]+)\}\}[\t ]*$/gm, (_, indent, name) => {
        const next = resolveInside(path.dirname(templatePath), name.trim());
        const rendered = renderTemplate(next, rootPrefix, values, [...stack, templatePath]);
        return rendered.split('\n').map(line => line ? indent + line : '').join('\n');
    });
    // includeの入れ子をすべて展開した後、最外層で設定値を置換する。
    if (stack.length > 0) return html;
    // テンプレートの値はHTML属性またはテキストとして安全に展開する。
    return html.replace(/\{\{([^{}]*)\}\}/g, (_, token) => {
        if (token === 'root') return rootPrefix;
        const match = /^value:([a-zA-Z0-9_]+)$/.exec(token);
        if (!match) throw new Error('未対応のテンプレート記法: ' + token);
        const key = match[1];
        if (!Object.hasOwn(values, key) || typeof values[key] !== 'string') {
            throw new Error('文字列の設定値が必要です: ' + key);
        }
        return values[key].replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[char]).replace(/\r/g, '&#13;').replace(/\n/g, '&#10;');
    });
}

/**
 * 指定された共通部品の生成領域だけを置換する。
 * @param {string} html ページ全体のHTML
 * @param {string} name 部品ID
 * @param {string} content 展開済み部品
 * @returns {string} 更新後のHTML
 */
function replaceRegion(html, name, content) {
    const begin = '<!-- BEGIN GENERATED: ' + name + ' -->';
    const end = '<!-- END GENERATED: ' + name + ' -->';
    const count = (needle) => html.split(needle).length - 1;

    if (count(begin) !== 1 || count(end) !== 1) {
        throw new Error('開始・終了マーカーは各1個必要です: ' + name);
    }

    const start = html.indexOf(begin);
    const finish = html.indexOf(end);
    const lineStart = html.lastIndexOf('\n', start - 1) + 1;
    const endLineStart = html.lastIndexOf('\n', finish - 1) + 1;
    const startLineEnd = html.indexOf('\n', start);
    const indent = html.slice(lineStart, start);
    const newline = html.includes('\r\n') ? '\r\n' : '\n';

    if (startLineEnd < 0 || finish <= start || endLineStart <= startLineEnd ||
        !/^[\t ]*$/.test(indent) || html.slice(endLineStart, finish) !== indent ||
        !/^[\t \r]*$/.test(html.slice(start + begin.length, startLineEnd)) ||
        !/^[\t \r]*$/.test(html.slice(finish + end.length).split('\n', 1)[0])) {
        throw new Error('マーカーの順序・位置・インデントが不正です: ' + name);
    }
    const inner = html.slice(startLineEnd + 1, endLineStart);
    if (/<!-- (?:BEGIN|END) GENERATED:/.test(inner)) {
        throw new Error('生成領域の入れ子は使用できません: ' + name);
    }
    const generated = content.split('\n').map(line => line ? indent + line : '').join(newline);
    return html.slice(0, startLineEnd + 1) + generated + newline + html.slice(endLineStart);
}


/**
 * 公開HTML全体を確認し、設定に登録されていない生成マーカーを検出する。
 * 登録済みページのみを比較する --check では、登録漏れを検出できなかったため追加。
 */
function verifyRegistrations(config) {
    const registered = new Set();
    for (const [name, spec] of Object.entries(config.components)) {
        for (const entry of spec.pages) {
            const file = resolveInside(siteDir, typeof entry === 'string' ? entry : entry.path);
            const key = file + '|' + name;
            if (registered.has(key)) throw new Error('部品の重複登録: ' + key);
            registered.add(key);
        }
    }
    const found = new Set();
    const issues = [];
    function visit(directory) {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            const file = path.join(directory, entry.name);
            if (entry.isDirectory() && !entry.name.startsWith('.') &&
                !['node_modules', 'components', 'build'].includes(entry.name)) {
                visit(file);
            } else if (entry.isFile() && /\.html$/i.test(entry.name)) {
                const html = fs.readFileSync(file, 'utf8');
                const begins = [...html.matchAll(/<!-- BEGIN GENERATED: ([^ ]+) -->/g)].map(m => m[1]);
                const ends = [...html.matchAll(/<!-- END GENERATED: ([^ ]+) -->/g)].map(m => m[1]);
                for (const name of new Set([...begins, ...ends])) {
                    const key = file + '|' + name;
                    if (!registered.has(key)) issues.push('未登録: ' + path.relative(siteDir, file) + ' / ' + name);
                    if (begins.filter(x => x === name).length !== 1 || ends.filter(x => x === name).length !== 1) {
                        issues.push('マーカー不足・重複: ' + path.relative(siteDir, file) + ' / ' + name);
                    }
                    found.add(key);
                }
            }
        }
    }
    visit(siteDir);
    for (const key of registered) {
        if (!found.has(key)) issues.push('マーカーが見つからない: ' + key);
    }
    if (issues.length) throw new Error('共通部品の登録不整合: \n' + issues.join('\n'));
}

/** 全ページを検証してから書き込み、通常の編集箇所は保持する。 */
function main() {
    const args = process.argv.slice(2);
    if (args.some(arg => arg !== '--check') || args.length > 1) {
        throw new Error('使用方法: node build/build-components.mjs [--check]');
    }
    const checkOnly = args.includes('--check');
    const config = JSON.parse(fs.readFileSync(path.join(siteDir, 'build/components.json'), 'utf8'));
    verifyRegistrations(config);
    const pages = new Map();

    for (const [name, spec] of Object.entries(config.components)) {
        if (!/^[a-zA-Z0-9_/-]+$/.test(name)) throw new Error('不正な部品ID: ' + name);
        const template = resolveInside(componentDir, spec.template);
        for (const entry of spec.pages) {
            // 従来の文字列指定と、ページ単位の設定付き指定の両方に対応する。
            const page = typeof entry === 'string' ? entry : entry.path;
            const values = { ...(spec.defaults ?? {}), ...(typeof entry === 'string' ? {} : entry.values ?? {}) };
            const absolute = resolveInside(siteDir, page);
            if (path.extname(absolute).toLowerCase() !== '.html') throw new Error('HTMLのみ指定できます: ' + page);
            if (!pages.has(absolute)) {
                const original = fs.readFileSync(absolute, 'utf8');
                pages.set(absolute, { original, result: original, name: page });
            }
            const state = pages.get(absolute);
            const relative = path.relative(path.dirname(absolute), siteDir).split(path.sep).join('/');
            const rootPrefix = relative ? relative + '/' : './';
            try {
                state.result = replaceRegion(state.result, name, renderTemplate(template, rootPrefix, values));
            } catch (error) {
                throw new Error(page + ': ' + error.message);
            }
        }
    }

    let changed = 0;
    for (const [absolute, page] of pages) {
        if (page.original === page.result) continue;
        changed++;
        if (!checkOnly) fs.writeFileSync(absolute, page.result, 'utf8');
        console.log((checkOnly ? '[未同期] ' : '[更新] ') + page.name);
    }
    console.log('対象: ' + pages.size + ' / ' + (checkOnly ? '未同期' : '更新') + ': ' + changed);
    if (checkOnly && changed) process.exitCode = 1;
}

try {
    main();
} catch (error) {
    console.error('[エラー] ' + error.message);
    process.exitCode = 1;
}
