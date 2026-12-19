/** @file migrate-download-auth.mjs @brief 登録済み認証データを保持したまま既存ファイルをESM化する一度限りの移行。 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {fileURLToPath} from "node:url";
import vm from "node:vm";
import {createHash} from "node:crypto";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const files=["js/pw.js","js/auth-decrypt.js","special/dl.html"];

/** @brief データ部分をバイト単位で維持し、既知の旧関数を除去。未知の形式は中止する。 */
export function migrateData(source,name,close,expectedFunctions,expectedTailHash) {
    const prefix=new RegExp("^\\uFEFF?const[ \\t]+"+name+"[ \\t]*=[ \\t]*"+(close==="];"?"\\[":"\\{"));
    // BOMは任意。元の文字列と改行は保持する。
    if(!prefix.test(source))throw new Error(name+" の宣言が想定と異なります。");
    const end=new RegExp("^"+(close==="];"?"\\]":"\\}")+";[ \\t]*(?=\\r?$)","m").exec(source);
    if(!end)throw new Error(name+" のデータ末尾が見つかりません。");
    const head=source.slice(0,end.index+end[0].length);
    // データ部分を実行せず構文だけ検査する。
    new vm.Script(head);
    const tail=source.slice(head.length);
    const newline=source.includes("\r\n")?"\r\n":"\n";
    if(tail.trim()===`export { ${name} };`)return source;
    const functions=[...tail.matchAll(/^(?:async )?function\s+(\w+)\s*\(/gm)].map(m=>m[1]);
    if(functions.join(",")!==expectedFunctions.join(","))
        throw new Error(name+" の関数構成が想定と異なります。上書きしません。");
    // 関数本体の独自変更も誤って破棄しない。改行のみ正規化して比較。
    const hash=createHash("sha256").update(tail.replace(/\r\n/g,"\n").trim()).digest("hex");
    if(hash!==expectedTailHash)throw new Error(name+" の既存ロジックが変更されています。");
    // 旧関数の構文確認。認証データ・関数は実行しない。
    new vm.Script(source);
    return head+newline+newline+`export { ${name} };`+newline;
}

export function migrateHTML(source) {
    const oldButton='onclick="gate();"';
    const newButton='id="download-gate-button"';
    const oldScripts=/<script src="\.\.\/js\/auth-decrypt\.js"><\/script>\r?\n[ \t]*<script src="\.\.\/js\/pw\.js"><\/script>/g;
    const newScript='<script type="module" src="../js/download-gate.js"></script>';
    if(source.includes(newButton) && source.includes(newScript) && !source.includes(oldButton))return source;
    if(source.split(oldButton).length!==2 || [...source.matchAll(oldScripts)].length!==1)
        throw new Error("special/dl.html の認証ボタンまたはscriptが想定と異なります。");
    return source.replace(oldButton,newButton).replace(oldScripts,newScript);
}

/** @brief 全ファイルの検証後に書き込みを行う。途中失敗では元に戻す。 */
export function migrate(directory=root,{check=false}={}) {
    const originals=files.map(file=>fs.readFileSync(path.join(directory,file),"utf8"));
    const next=[
        migrateData(originals[0],"ENCRYPTED_PRODUCTS","];",["gate","findProduct","createAuthHash","sha256"],"08d3978d51ef1e02eff1ce85a3636a36206c09217758dddb3a66dbaa30a563d1"),
        migrateData(originals[1],"AUTH_SECRETS","};",["decryptProduct","createAesKey","hexToBytes"],"2729d706f2975dd1fc728c8070a6ae1f6e0e99184b50be28ed3140ae4df817f8"),
        migrateHTML(originals[2])
    ];
    const changed=files.filter((_,i)=>originals[i]!==next[i]);
    if(!changed.length || check)return {changed,backup:null};
    const backup=fs.mkdtempSync(path.join(os.tmpdir(),"cadence-dlc-auth-backup-"));
    for(const [i,file] of files.entries()){
        const target=path.join(backup,file);
        fs.mkdirSync(path.dirname(target),{recursive:true});
        fs.writeFileSync(target,originals[i],{mode:0o600});
    }
    try {
        for(const [i,file] of files.entries())if(originals[i]!==next[i])
            fs.writeFileSync(path.join(directory,file),next[i]);
    } catch(error) {
        try {
            for(const [i,file] of files.entries())if(originals[i]!==next[i])
                fs.writeFileSync(path.join(directory,file),originals[i]);
        } catch {
            // バックアップはプロジェクト外に残す。
            throw new Error("復元に失敗しました。バックアップから戻してください: "+backup);
        }
        throw error;
    }
    return {changed,backup};
}

if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
    try{
        const check=process.argv.includes("--check");
        const {changed,backup}=migrate(root,{check});
        console.log(check?"[確認]":"[移行完了]",changed.length?"対象: "+changed.join(", "):"移行済み");
        if(backup)console.log("バックアップ（サイト外）:",backup);
    } catch(error) {
        // データを含む構文エラーなどはその本文を出力しない。
        console.error("[移行中止] ファイル形式または書き込みを確認してください。");
        if(typeof error.message==="string" && error.message.startsWith("復元に失敗しました。"))console.error(error.message);
        process.exitCode=1;
    }
}
