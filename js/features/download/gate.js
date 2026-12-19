/** @file gate.js @brief DLC入口の入力、照合、セッション登録、遷移。 */
import { findProduct } from "./auth-crypto.js";
import { ACCESS_KEY } from "./session.js";
const ACCESS_DURATION=30*60*1000;

/**
 * @brief 既存のプロンプトUIを維持し、認証中の連打を防ぐ。
 * @param {HTMLElement} button 入力ボタン
 * @param {Object} options 登録データと実行環境（テスト時に置換可能）
 */
export function setupGate(button,{products,secrets,env=window,lookup=findProduct}) {
    if(!button || button.dataset.gateReady)return;
    button.dataset.gateReady="true";
    let busy=false;
    button.addEventListener("click",async()=>{
        if(busy)return;
        busy=true;
        button.disabled=true;
        try {
            const input=env.prompt("ダウンロードコードを入力してください:","");
            if(input===null)return;
            const code=input.trim();
            if(!code){env.alert("ダウンロードコードを入力してください。");return;}
            if(!/^[a-zA-Z0-9-]+$/.test(code)){
                env.alert("半角英数字とハイフンのみを入力してください。");return;
            }
            const product=await lookup(code,products,secrets);
            if(!product){
                env.alert("ダウンロードコードが正しくありません。");return;
            }
            env.sessionStorage.setItem(ACCESS_KEY,JSON.stringify({
                token:product.token,
                zipPassword:product.zipPassword,
                expiresAt:Date.now()+ACCESS_DURATION
            }));
            env.location.href="dlc.html?t="+encodeURIComponent(product.token);
        } catch {
            env.alert("認証処理に失敗しました。時間をおいて再度お試しください。");
        } finally {
            busy=false;
            button.disabled=false;
        }
    });
}
