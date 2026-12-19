/** @file styles.js @brief 既存作品ナビゲーションのスタイル。 */
export function injectStylesOnce() {
    if (document.getElementById("album-nav-style")) return;
    const style = document.createElement("style");
    style.id = "album-nav-style";
    style.textContent = `
      .album-nav{
        display:flex;justify-content:space-between;
      }
      .album-nav a{
        flex:1;display:block;padding:.9rem 1rem;
        color:inherit;text-decoration:none;
        transition:background .15s ease, transform .15s ease
      }
      .album-nav a:hover{background:#eee;transform:translateY(-2px)}
      .album-nav .label{display:block;font-size:.85em;opacity:.8}
      .album-nav .title{
        font-weight:600;font-size:1em;margin-top:.2em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis
      }
      .album-nav .disabled{pointer-events:none;opacity:.45}
      @media (prefers-color-scheme: dark){
        .album-nav{border-top-color:rgba(255,255,255,.12);}
        .album-nav a{background:#222;color:#fff;}
        .album-nav a:hover{background:#2a2a2a;}
      }
    `;
    document.head.appendChild(style);
}
