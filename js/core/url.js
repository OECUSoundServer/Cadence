/** @file url.js @brief HTTP(S)リンクの共通検証。 */
/** @brief HTML属性へ使う相対リンクを維持し、HTTP(S)以外のURLを拒否する。 */
export function safeLink(value,fallback="#") {
    if(typeof value!=="string"||!value.trim())return fallback;
    try{
        const parsed=new URL(value,"https://example.invalid/");
        return ["http:","https:"].includes(parsed.protocol)?value:fallback;
    }catch{return fallback;}
}
