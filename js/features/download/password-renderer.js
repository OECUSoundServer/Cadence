/** @file password-renderer.js @brief 確認済みセッションからZIP解凍パスワードを表示する。 */
import { drawProtectedCode } from "./password-canvas.js";

/** @brief パスワードなしでは非表示。描画方式は従来のCanvasを維持する。 */
export function renderZipPassword(access) {
    const area=document.getElementById("zip-password-area");
    const canvas=document.getElementById("zip-password-canvas");
    if(!area||!canvas)return;
    const password=access?.zipPassword;
    area.hidden=!password;
    if(password)drawProtectedCode(canvas,password,access.token||"");
}
