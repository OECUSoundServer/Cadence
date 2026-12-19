/**
 * @file http.js
 * @brief データ取得・HTTPエラー処理の共通基盤。
 * @details ページのDOMや特定のデータ形式には依存しない。
 */

/** HTTP応答が成功しなかった場合のエラー。 */
export class HttpError extends Error {
    /**
     * @param {Response} response 失敗したHTTP応答
     * @param {string|URL} requestedUrl リクエスト先
     */
    constructor(response, requestedUrl) {
        super('HTTP ' + response.status + ': ' + (response.url || String(requestedUrl)));
        this.name = 'HttpError';
        /** @type {number} HTTPステータスコード。 */
        this.status = response.status;
        /** @type {string} 応答URL。 */
        this.url = response.url || String(requestedUrl);
    }
}

/**
 * @brief 指定先からJSONを取得する。
 * @param {string|URL} url 取得先（相対URLはページの基準URL）
 * @param {RequestInit} [options={}] fetchのオプション（cacheやsignal等）
 * @returns {Promise<unknown>} JSONから解析したデータ
 * @throws {HttpError} HTTP応答が失敗した場合
 * @throws {Error} 通信・JSON解析に失敗した場合
 */
export async function fetchJson(url, options = {}) {
    const response = await fetch(url, options);
    if (!response.ok) throw new HttpError(response, url);
    // 通信エラー、JSON解析エラーは呼び出し元にそのまま通知する。
    return response.json();
}
