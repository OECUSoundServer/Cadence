/** @file auth-crypto.js @brief 既存DLC認証のハッシュ・復号処理（方式は変更しない）。 */

function hexToBytes(hex) {
    if(typeof hex!=="string" || hex.length%2!==0 || !/^[0-9a-f]*$/i.test(hex))
        throw new Error("不正なHEXデータです。");
    return Uint8Array.from(hex.match(/../g)||[],byte=>parseInt(byte,16));
}
function toHex(buffer) {
    return Array.from(new Uint8Array(buffer),byte=>byte.toString(16).padStart(2,"0")).join("");
}
async function sha256(text,subtle) {
    return toHex(await subtle.digest("SHA-256",new TextEncoder().encode(text)));
}

/** @brief 既存の商品生成ツールと同一の認証ハッシュを生成する。 */
export async function createAuthHash(code,productKey,subtle=globalThis.crypto.subtle) {
    const firstHash=await sha256(code,subtle);
    return sha256(productKey+":"+firstHash+":Cadence-DLC",subtle);
}

/** @brief 登録済み商品データを既存の形式で復号する。 */
export async function decryptProduct(encrypted,secrets,subtle=globalThis.crypto.subtle) {
    const secret=Object.hasOwn(secrets,encrypted.id)?secrets[encrypted.id]:null;
    if(!secret)throw new Error("復号キーがありません。");
    const hash=await subtle.digest("SHA-256",new TextEncoder().encode(secret));
    const key=await subtle.importKey("raw",hash,{name:"AES-GCM"},false,["decrypt"]);
    const decrypted=await subtle.decrypt({name:"AES-GCM",iv:hexToBytes(encrypted.iv)},key,hexToBytes(encrypted.data));
    return JSON.parse(new TextDecoder().decode(decrypted));
}

/** @brief 入力コードが一致する商品を探す。コード・復号結果はログに出さない。 */
export async function findProduct(code,products,secrets,subtle=globalThis.crypto.subtle) {
    for(const encrypted of products) {
        try {
            const product=await decryptProduct(encrypted,secrets,subtle);
            if(!product || typeof product.key!=="string" || typeof product.hash!=="string" ||
                typeof product.token!=="string" || !product.token)continue;
            if(await createAuthHash(code,product.key,subtle)===product.hash)return product;
        } catch {
            // 壊れた登録情報は他の商品への照合を妨げない。内容はログに出さない。
        }
    }
    return null;
}
