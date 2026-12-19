/** @file controller.js @brief ポータルの注目バナー操作・自動再生制御。 */
import { loadBanners } from "./repository.js";
import { wrapSlideIndex } from "./model.js";
import { renderSlides, renderActiveSlide, setControlsVisible } from "./renderer.js";
import { createAutoplay } from "./autoplay.js";

/** @brief 注目バナーを読み込み、ページ内の操作を初期化する。 */
export async function initSlider() {
    const viewport=document.getElementById("slider-viewport");
    const dotsContainer=document.getElementById("slider-dots");
    const prevButton=document.getElementById("slider-prev");
    const nextButton=document.getElementById("slider-next");
    const slider=document.getElementById("pickup-slider");
    if(!viewport || !dotsContainer || !slider || slider.dataset.ready) return;
    slider.dataset.ready="true";
    const controls=slider.querySelector(".slider-controls");

    // 読み込み中・エラー・空データの際の操作を無効にする。
    setControlsVisible(controls,false);
    let banners;
    try {
        banners=await loadBanners();
    } catch(error) {
        console.error("[PORTAL] バナーを読み込めませんでした。",error);
        viewport.textContent="バナーを読み込めませんでした。";
        return;
    }
    if(!banners.length) {
        viewport.textContent="現在、注目のお知らせはありません。";
        return;
    }

    let currentIndex=0;
    const autoplay=createAutoplay(()=>showSlide(currentIndex+1));
    const {slides,dots}=renderSlides(viewport,dotsContainer,banners,selectSlide);
    function showSlide(index) {
        currentIndex=wrapSlideIndex(index,slides.length);
        renderActiveSlide(slides,dots,currentIndex);
    }
    function selectSlide(index) {
        showSlide(index);
        // 手動操作でも、他の停止条件は解除しない。
        autoplay.restart();
    }

    showSlide(0);
    if(slides.length===1) return;
    setControlsVisible(controls,true);
    prevButton?.addEventListener("click",()=>selectSlide(currentIndex-1));
    nextButton?.addEventListener("click",()=>selectSlide(currentIndex+1));

    // マウス・フォーカス・タブ 非表示・動きの低減を別々の停止条件で管理。
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    autoplay.setPaused("hover",slider.matches(":hover"));
    autoplay.setPaused("focus",slider.contains(document.activeElement));
    autoplay.setPaused("hidden",document.hidden);
    autoplay.setPaused("motion",motion.matches);
    slider.addEventListener("mouseenter",()=>autoplay.setPaused("hover",true));
    slider.addEventListener("mouseleave",()=>autoplay.setPaused("hover",false));
    slider.addEventListener("focusin",()=>autoplay.setPaused("focus",true));
    slider.addEventListener("focusout",event=>{
        if(!slider.contains(event.relatedTarget)) autoplay.setPaused("focus",false);
    });
    document.addEventListener("visibilitychange",()=>autoplay.setPaused("hidden",document.hidden));
    motion.addEventListener?.("change",event=>autoplay.setPaused("motion",event.matches));
    window.addEventListener("pagehide",()=>autoplay.setPaused("pagehide",true));
    window.addEventListener("pageshow",()=>{
        autoplay.setPaused("hidden",document.hidden);
        autoplay.setPaused("hover",slider.matches(":hover"));
        autoplay.setPaused("focus",slider.contains(document.activeElement));
        autoplay.setPaused("motion",motion.matches);
        autoplay.setPaused("pagehide",false);
    });
    autoplay.restart();
}
