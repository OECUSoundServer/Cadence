/**
 * Cadence 共通HTML部品 自動ビルド
 * components/ 内のHTMLとビルド設定を監視し、変更時に生成処理を実行する。
 * 外部パッケージ不要。Node.js 18以上を想定。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const componentDir = path.join(siteDir, 'components');
const configPath = path.join(siteDir, 'build/components.json');
const builderPath = path.join(siteDir, 'build/build-components.mjs');

// エディターの保存処理が完了するまで、同じ状態が継続するのを待つ間隔（ms）。
const intervalMs = 500;

/** 共通部品のHTMLファイルをサブフォルダも含めて収集する。 */
function listHtmlFiles(directory) {
    const files = [];
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const absolute = path.join(directory, entry.name);
        if (entry.isDirectory()) files.push(...listHtmlFiles(absolute));
        else if (entry.isFile() && path.extname(entry.name).toLowerCase() === '.html') {
            files.push(absolute);
        }
    }
    return files;
}

/**
 * 変更検知用の内容ハッシュを取得する。
 * ファイルの追加・削除・リネームも含め、監視対象の状態を比較する。
 * 出力されたサイトページは監視しないため、ビルドによる再実行を防止できる。
 */
function snapshot() {
    const files = [...listHtmlFiles(componentDir), configPath, builderPath].sort();
    const hash = createHash('sha256');
    for (const file of files) {
        const content = fs.readFileSync(file);
        hash.update(JSON.stringify([path.relative(siteDir, file), content.length]));
        hash.update(content);
    }
    return hash.digest('hex');
}

/** 既存のビルドツールを実行し、失敗時も変更監視を続ける。 */
function build() {
    console.log('\n[自動ビルド] ' + new Date().toLocaleTimeString('ja-JP'));
    const result = spawnSync(process.execPath, [builderPath], {
        cwd: siteDir,
        stdio: 'inherit',
        windowsHide: true
    });
    if (result.error || result.status !== 0) {
        console.error('[ビルド失敗] ' + (result.error?.message ?? '終了コード: ' + result.status));
        console.error('設定や部品を修正して保存すると再実行します。');
        return;
    }
    console.log('[ビルド完了]');
}

// 最後にビルドした状態。失敗した場合も同じ内容で繰り返さない。
let lastBuilt = null;
// 保存途中のビルドを避けるため、連続する2回の監視で同じ内容を確認する。
let pending = null;
let lastError = null;

function poll() {
    try {
        const current = snapshot();
        lastError = null;
        if (current === lastBuilt) {
            pending = null;
            return;
        }
        if (current !== pending) {
            pending = current;
            return;
        }
        pending = null;
        lastBuilt = current;
        build();
    } catch (error) {
        // エディターが一時的にファイルを移動する場合もあるため、監視は継続する。
        pending = null;
        if (lastError !== error.message) {
            console.error('[監視エラー] ' + error.message);
            console.error('対象ファイルを修正すると監視を再開します。');
            lastError = error.message;
        }
    }
}

console.log('[監視開始] components/、build/components.json、build/build-components.mjs');
console.log('共通部品や設定を保存すると、自動的にHTMLを生成します。');
console.log('停止するには Ctrl+C を押してください。');
poll();
const timer = setInterval(poll, intervalMs);
process.once('SIGINT', () => {
    clearInterval(timer);
    console.log('\n[監視終了]');
});
