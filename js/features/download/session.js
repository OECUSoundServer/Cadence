/** @file session.js @brief DLCページの既存セッション・遷移元確認。 */
export const ACCESS_KEY="cadenceDlcAccess";

/** @brief 同一オリジンのdl.htmlからの遷移か確認する。 */
export function checkReferrer(referrer,origin) {
    if(!referrer)return false;
    try {
        const url=new URL(referrer);
        return url.origin===origin && url.pathname.endsWith("/special/dl.html");
    } catch {
        return false;
    }
}

/**
 * @brief 従来と同じtoken・遷移元・有効期限の照合を行う。
 * @returns {Object|null} 確認済みアクセス情報、またはnull。
 * @details 静的サイト内の画面遷移制御であり、サーバー側の認可ではない。
 */
export function readAccess(token,{referrer,origin,storage,now=Date.now()}) {
    if(!token || !checkReferrer(referrer,origin))return null;
    const clear=()=>{
        try {storage.removeItem(ACCESS_KEY);} catch { /* 利用不可の場合は拒否する */ }
    };
    try {
        const stored=storage.getItem(ACCESS_KEY);
        if(!stored)return null;
        let access;
        try {access=JSON.parse(stored);} catch {clear();return null;}
        if(!access || typeof access!=="object"){clear();return null;}
        if(!access.token || access.token!==token)return null;
        if(!Number.isFinite(access.expiresAt)||now>access.expiresAt){clear();return null;}
        return access;
    } catch {
        return null;
    }
}
