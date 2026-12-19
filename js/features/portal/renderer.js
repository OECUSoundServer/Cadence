/** @file renderer.js @brief ロゴ・注目バナー・切替ボタンのDOM描画。 */

function element(tag,className,text) {
    const node=document.createElement(tag);
    if(className) node.className=className;
    if(text!==undefined) node.textContent=text;
    return node;
}

/** @brief ロゴの読み込み失敗時に既存の代替表示を有効化する。 */
export function initCircleLogos() {
    document.querySelectorAll(".circle-logo").forEach(img=>{
        const area=img.closest(".circle-logo-area");
        const showFallback=()=>area?.classList.add("no-image");
        img.addEventListener("error",showFallback);
        if(img.complete && img.naturalWidth===0) showFallback();
    });
}

/** @brief バナー画像がない場合の既存テキスト表示を生成する。 */
function createFallback(banner) {
    const fallback=element("div","slide-fallback");
    if(banner.circle==="nyarphy" || banner.circle==="common") fallback.classList.add(banner.circle);
    fallback.append(element("h3","",banner.title),element("p","",banner.description));
    return fallback;
}

/** @brief 1枚分のバナーを作成する。画像エラー時にも内容を表示する。 */
export function createSlide(banner) {
    const slide=element("div","slide");
    const link=element("a","slide-link");
    if(banner.url) link.href=banner.url;
    link.setAttribute("aria-label",banner.title || "お知らせを開く");

    const fallback=createFallback(banner);
    if(banner.image) {
        const img=element("img","slide-image");
        img.alt=banner.title;
        img.style.objectPosition=banner.position;
        img.addEventListener("error",()=>img.replaceWith(fallback),{once:true});
        link.append(img);
        img.src=banner.image;
        if(img.complete && img.naturalWidth===0) img.replaceWith(fallback);
    } else link.append(fallback);

    slide.append(link);
    return {slide,link};
}

/** @brief バナーと操作ドットをまとめて生成する。 */
export function renderSlides(viewport,dotsContainer,banners,onSelect) {
    const slides=banners.map(createSlide);
    const dots=banners.map((banner,index)=>{
        const dot=element("button","slider-dot");
        dot.type="button";
        dot.setAttribute("aria-label",`${index+1}枚目のバナーを表示`);
        dot.addEventListener("click",()=>onSelect(index));
        return dot;
    });
    viewport.replaceChildren(...slides.map(item=>item.slide));
    dotsContainer.replaceChildren(...dots);
    return {slides,dots};
}

/** @brief 選択状態とアクセシビリティ属性を更新する。 */
export function renderActiveSlide(slides,dots,index) {
    slides.forEach(({slide,link},i)=>{
        const active=i===index;
        slide.classList.toggle("active",active);
        slide.setAttribute("aria-hidden",String(!active));
        if(active && link.hasAttribute("href")) link.removeAttribute("tabindex");
        else link.setAttribute("tabindex","-1");
    });
    dots.forEach((dot,i)=>{
        const active=i===index;
        dot.classList.toggle("active",active);
        dot.setAttribute("aria-current",String(active));
    });
}

/** @brief バナーが0枚または1枚のとき、不要な切替UIを非表示にする。 */
export function setControlsVisible(controls,visible) {
    if(!controls) return;
    controls.hidden=!visible;
    // 既存CSSのdisplay:flexがhiddenの既定表示を上書きしないようにする。
    controls.style.display=visible?"":"none";
}
