/**
 * Cadence / にゃーふぃーの法則 フッター統一ツール
 * 引数なし: 変更予定の確認。--apply: 登録と依存関係の追加。
 * 既存ページの本文・独自フッター・過去の共通設定は保持する。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = path.join(root, 'build/components.json');
const fontAwesome = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css';

/** 元のフッターとの構造比較用。設定値と整形の差は許容する。 */
function fingerprint(html) {
    const normalized = html.replace(/data-share-title="[^"]*"/g, 'data-share-title="TITLE"')
        .replace(/data-hashtags="[^"]*"/g, 'data-hashtags="TAGS"')
        .replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ')
        .replace(/\s*\/?>/g, '>').replace(/>\s+</g, '><').trim();
    return createHash('sha256').update(normalized).digest('hex');
}

/** 属性値の基本的なHTML文字参照を元の文字列に戻す。未知の参照は手動で確認する。 */
function decode(value) {
    if (/&(?!(?:amp|quot|apos|lt|gt|#\d+|#x[\da-fA-F]+);)[a-zA-Z\d]+;/.test(value)) {
        throw new Error('設定値に特殊な文字参照があります');
    }
    return value.replace(/&(?:amp|quot|apos|lt|gt|#\d+|#x[\da-fA-F]+);/g, token => {
        const known = { '&amp;':'&', '&quot;':'"', '&apos;':"'", '&lt;':'<', '&gt;':'>' };
        if (Object.hasOwn(known, token)) return known[token];
        const hex = token.startsWith('&#x');
        return String.fromCodePoint(Number.parseInt(token.slice(hex ? 3 : 2, -1), hex ? 16 : 10));
    });
}

/** HTMLの閉じタグ直前へ不足した依存関係を追加する。 */
function insertBeforeClosing(html, tag, lines) {
    if (!lines.length) return html;
    const matches = [...html.matchAll(new RegExp('^([\\t ]*)</' + tag + '>[\\t ]*\\r?$', 'gmi'))];
    if (matches.length !== 1) throw new Error('閉じタグを一意に検出できません: ' + tag);
    const m = matches[0];
    const nl = html.includes('\r\n') ? '\r\n' : '\n';
    return html.slice(0, m.index) + lines.map(line => m[1] + '    ' + line + nl).join('') + html.slice(m.index);
}

/** 実際のscriptタグのsrcから既存のスクリプトを判定する。 */
function hasScript(html, name) {
    return [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)]
        .some(m => m[1].split(/[?#]/)[0].split('/').pop() === name);
}

/** 共通フッターに必要なJSを追加する。既存のJSは削除・並べ替えしない。 */
function ensureDependencies(html, target) {
    const relative = path.posix.relative(path.posix.dirname(target.path), '.') || '.';
    const names = target.site === 'cadence' ? ['year.js', 'share.js'] : ['share.js'];
    const missing = names.filter(name => !hasScript(html, name));
    const lines = missing.map(name => '<script src="' + relative + '/js/' + name + '"></script>');
    let result = insertBeforeClosing(html, 'body', lines);
    let iconCss = false;
    // 新規に共有ボタンを追加するページのみ、必要なアイコンCSSがなければ補う。
    if (missing.includes('share.js') &&
        !/<link\b[^>]*href=["'][^"']*(?:font-awesome\/6\.|fontawesome[^"']*\/v6\.|fontawesome[^"']*\/6\.)[^"']*["']/i.test(html)) {
        result = insertBeforeClosing(result, 'head', ['<link rel="stylesheet" href="' + fontAwesome + '">']);
        iconCss = true;
    }
    return { html: result, scripts: missing, iconCss };
}

/** 生成範囲を登録し、元のページ固有設定を引き継ぐ。 */
function migrate(html, target, spec) {
    const id = target.site + '/footer';
    const begin = '<!-- BEGIN GENERATED: ' + id + ' -->';
    const end = '<!-- END GENERATED: ' + id + ' -->';
    const registered = spec.pages.some(entry => (typeof entry === 'string' ? entry : entry.path) === target.path);
    const starts = html.split(begin).length - 1;
    const ends = html.split(end).length - 1;
    if (registered || starts || ends) {
        if (registered && starts === 1 && ends === 1 && html.indexOf(begin) < html.indexOf(end)) {
            return { html, already: true };
        }
        throw new Error('登録と生成マーカーが一致していません');
    }

    const regex = target.site === 'cadence'
        ? /^([ \t]*)<footer id="footer" class="dark">[\s\S]*?<\/footer>/gm
        : /^([ \t]*)<footer class="site-footer">[\s\S]*?<\/footer>/gm;
    const matches = [...html.matchAll(regex)];
    if (matches.length !== 1) throw new Error('既存フッターを一意に検出できません');
    const m = matches[0];
    if (fingerprint(m[0]) !== target.original) throw new Error('元のフッターとは異なる独自構造です');
    const tail = html.slice(m.index + m[0].length).split('\n', 1)[0];
    if (tail.trim()) throw new Error('フッター終了タグに別の記述があります');
    const outside = html.slice(0, m.index) + html.slice(m.index + m[0].length);
    if (/\bid\s*=\s*["'](?:year-range|share-buttons)["']/i.test(outside)) {
        throw new Error('フッター外に同じIDが存在します');
    }
    const title = m[0].match(/data-share-title="([^"]*)"/);
    const tags = m[0].match(/data-hashtags="([^"]*)"/);
    // 従来共有ボタンがないページではdocument.titleを使用する（share.jsの既存仕様）。
    const values = {
        shareTitle: title ? decode(title[1]) : '',
        hashtags: tags ? decode(tags[1]) : (target.site === 'cadence' ? 'Cadence' : 'にゃーふぃーの法則')
    };
    const nl = html.includes('\r\n') ? '\r\n' : '\n';
    const region = m[1] + begin + nl + m[0] + nl + m[1] + end;
    const marked = html.slice(0, m.index) + region + html.slice(m.index + m[0].length);
    const result = ensureDependencies(marked, target);
    spec.pages.push({ path: target.path, values });
    return { ...result, already: false };
}

try {
    const args = process.argv.slice(2);
    if (args.length > 1 || args.some(arg => arg !== '--apply')) {
        throw new Error('使用方法: node build/unify-footers.mjs [--apply]');
    }
    const apply = args.includes('--apply');
    const configOriginal = fs.readFileSync(configPath, 'utf8');
    const config = JSON.parse(configOriginal.replace(/^\uFEFF/, ''));
    if (!Array.isArray(config.components?.['cadence/footer']?.pages)) {
        throw new Error('先にv0.2の初回移行を完了してください');
    }
    config.components['nyarphy/footer'] ??= {
        template: 'nyarphy/footer.html',
        defaults: { hashtags: 'にゃーふぃーの法則', shareTitle: 'にゃーふぃーの法則｜公式サイト' },
        pages: []
    };
    if (!Array.isArray(config.components['nyarphy/footer'].pages)) throw new Error('nyarphy/footer設定が不正です');
    const targets = JSON.parse(fs.readFileSync(path.join(root, 'build/footer-pages.json'), 'utf8'));
    const changes = [];
    const stats = { cadence: 0, nyarphy: 0, registered: 0, skipped: 0, js: 0, css: 0 };
    for (const target of targets) {
        if (!['cadence', 'nyarphy'].includes(target.site) || target.path === 'special/dlc.html' || target.path === 'index.html') {
            throw new Error('対象外ページを指定しています: ' + target.path);
        }
        const file = path.resolve(root, target.path);
        const relative = path.relative(root, file);
        if (relative.startsWith('..') || path.isAbsolute(relative) || path.extname(file) !== '.html') {
            throw new Error('不正なパス: ' + target.path);
        }
        try {
            const original = fs.readFileSync(file, 'utf8');
            const result = migrate(original, target, config.components[target.site + '/footer']);
            if (result.already) {
                stats.registered++;
                continue;
            }
            changes.push({ file, original, html: result.html });
            stats[target.site]++;
            stats.js += result.scripts.length;
            stats.css += Number(result.iconCss);
            console.log((apply ? '[登録]' : '[登録予定]') + ' ' + target.path +
                (result.scripts.length ? ' / JS追加: ' + result.scripts.join(', ') : '') +
                (result.iconCss ? ' / アイコンCSS追加' : ''));
        } catch (error) {
            stats.skipped++;
            console.warn('[スキップ] ' + target.path + ': ' + error.message);
        }
    }
    if (apply && changes.length) {
        // 編集の競合を検出してから、対象HTMLと設定ファイルを順番に更新する。
        if (fs.readFileSync(configPath, 'utf8') !== configOriginal) throw new Error('処理中に設定が編集されました');
        for (const item of changes) {
            if (fs.readFileSync(item.file, 'utf8') !== item.original) throw new Error('処理中にページが編集されました: ' + item.file);
        }
        for (const item of changes) fs.writeFileSync(item.file, item.html, 'utf8');
        // 自動ビルドの監視を最後に発火させる。
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
    }
    console.log('\n' + (apply ? '登録結果' : '確認結果（変更なし）') +
        ': Cadence ' + stats.cadence + ' / にゃーふぃー ' + stats.nyarphy +
        ' / 登録済み ' + stats.registered + ' / スキップ ' + stats.skipped +
        ' / 追加JS ' + stats.js + ' / 追加CSS ' + stats.css);
    if (!apply) console.log('問題なければ --apply を付けて再実行してください。');
    else if (changes.length) console.log('自動ビルドで反映されます。監視停止中はCtrl+Shift+Bを実行してください。');
} catch (error) {
    console.error('[エラー] ' + error.message);
    process.exitCode = 1;
}
