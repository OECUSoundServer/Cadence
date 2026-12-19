/** @file portal.js @brief サークルポータルの初期化。 */
import { onDomReady } from "./core/dom.js";
import { initCircleLogos } from "./features/portal/renderer.js";
import { initSlider } from "./features/portal/controller.js";

onDomReady(()=>{
    initCircleLogos();
    initSlider();
});
