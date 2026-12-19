/** @file download-gate.js @brief DLC入口の初期化。登録済みデータは既存ファイルから読み込む。 */
import { onDomReady } from "./core/dom.js";
import { ENCRYPTED_PRODUCTS } from "./pw.js";
import { AUTH_SECRETS } from "./auth-decrypt.js";
import { setupGate } from "./features/download/gate.js";

onDomReady(()=>setupGate(document.getElementById("download-gate-button"),{
    products:ENCRYPTED_PRODUCTS,
    secrets:AUTH_SECRETS
}));
