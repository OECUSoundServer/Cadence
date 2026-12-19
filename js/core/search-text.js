/** @file search-text.js @brief 検索文字列の正規化・検索語の共通基盤。 */
/** @brief 全半角、大文字小文字、カタカナ/ひらがなの差を吸収する。 */
export function normalizeText(value) {
    return String(value ?? "").normalize("NFKC").toLowerCase()
        .replace(/[ァ-ヶ]/g, char => String.fromCharCode(char.charCodeAt(0) - 0x60));
}

/** @brief 空白区切りの検索語を取得する。 */
export function tokenize(query) {
    return [...new Set(normalizeText(query).trim().split(/\s+/u).filter(Boolean))];
}

