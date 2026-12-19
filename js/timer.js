/** @file timer.js @brief ページ内の締切タイマーを初期化する。 */
import { onDomReady } from "./core/dom.js";
import { startCountdowns } from "./core/countdown.js";
onDomReady(startCountdowns);
