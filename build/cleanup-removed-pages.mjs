/**
 * @file cleanup-removed-pages.mjs
 * @brief 公開サイトから退避・削除済みのツールやサンプルの登録を整理する。
 * @details 実ファイルを削除しない。存在しない既知の整理対象だけを設定から除外する。
 *          引数なしは確認のみ、--applyで設定を保存する。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configName = 'build/components.json';
// 一括移行用の候補一覧にも退避済みの項目を残さない。
const manifestNames = ['build/adopt-standard-pages.json', 'build/footer-pages.json', 'build/nyarphy-header-pages.json'];
const changes = [];

/** @brief サイト内の安全な相対パスに解決する。 */
function resolve(relative) {
    if (typeof relative !== 'string' || path.isAbsolute(relative)) throw new Error('不正なパス: ' + relative);
    const file = path.resolve(root, relative);
    const boundary = path.relative(root, file);
    if (!boundary || boundary === '..' || boundary.startsWith('..' + path.sep) || path.isAbsolute(boundary)) {
        throw new Error('範囲外のパス: ' + relative);
    }
    return file;
}

/** @brief 退避・削除予定として確認されたファイルの範囲を特定する。 */
function isRetiredCandidate(relative) {
    return /^(?:generate|tools)\//.test(relative) ||
        ['sample.html','special/key.html','header.html','Header2.html','js/include.js'].includes(relative);
}

/** @brief 実際に存在しない項目だけを除去し、未知のページ消失はエラーにする。 */
function prune(list, label) {
    return list.filter(item => {
        const relative = typeof item === 'string' ? item : item.path;
        if (fs.existsSync(resolve(relative))) return true;
        if (!isRetiredCandidate(relative)) throw new Error('公開ページが見つかりません（自動除外しません）: ' + relative);
        console.log('[登録除外予定] ' + label + ' / ' + relative);
        return false;
    });
}

/** @brief JSONを読み込み、変更がある場合だけ保存候補に登録する。 */
function editJson(relative, transform) {
    const file = resolve(relative);
    const original = fs.readFileSync(file,'utf8');
    const parsed = JSON.parse(original.replace(/^\uFEFF/, ''));
    const before = JSON.stringify(parsed);
    const result = transform(parsed);
    if (JSON.stringify(result) === before) return;
    const newline = original.includes('\r\n') ? '\r\n' : '\n';
    const updated = (original.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(result, null, 2).replaceAll('\n',newline) + newline;
    changes.push({relative,file,original,updated});
}

try {
    const args = process.argv.slice(2);
    if (args.length > 1 || args.some(arg => arg !== '--apply')) throw new Error('使用方法: node build/cleanup-removed-pages.mjs [--apply]');
    const apply = args.includes('--apply');
    editJson(configName, config => {
        for (const [id,spec] of Object.entries(config.components)) {
            if (!Array.isArray(spec.pages)) throw new Error('不正な部品設定: ' + id);
            spec.pages = prune(spec.pages, id);
            console.log('[対象数] ' + id + ': ' + spec.pages.length);
        }
        return config;
    });
    for (const manifest of manifestNames) {
        if (!fs.existsSync(resolve(manifest))) continue;
        editJson(manifest, entries => prune(entries, manifest));
    }

    // サンプル記事を削除済みの場合のみ、作品データの該当項目を除外する。
    if (!fs.existsSync(resolve('sample.html')) && fs.existsSync(resolve('portfolio/data.json'))) {
        editJson('portfolio/data.json', data => {
            if (!Array.isArray(data)) throw new Error('作品データの形式が変更されています');
            return data.filter(entry => {
                const remove = entry.href === '../sample.html';
                if (remove) console.log('[記事除外予定] portfolio/data.json / ' + entry.title);
                return !remove;
            });
        });
    }

    if (apply) {
        // 同時編集中のファイルを上書きしない。
        for (const item of changes) {
            if (fs.readFileSync(item.file,'utf8') !== item.original) throw new Error('確認中に変更されたファイル: ' + item.relative);
        }
        // 監視されるcomponents.jsonは最後に保存する。
        changes.sort((a,b) => Number(a.relative === configName) - Number(b.relative === configName));
        for (const item of changes) {
            fs.writeFileSync(item.file,item.updated,'utf8');
            console.log('[更新] ' + item.relative);
        }
    }
    console.log((apply ? '更新' : '変更予定（実ファイルは未変更）') + ': ' + changes.length + ' ファイル');
    if (!apply) console.log('問題がなければ --apply で実行してください。');
} catch (error) {
    console.error('[エラー] ' + error.message);
    process.exitCode = 1;
}
