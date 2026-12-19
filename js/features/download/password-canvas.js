/** @file password-canvas.js @brief 既存のZIP解凍パスワードのCanvas描画。 */
export function drawProtectedCode(
    canvas,
    password,
    token
) {

    const ctx =
        canvas.getContext("2d");

    if (!ctx) {
        return;
    }

    const width =
        canvas.width;

    const height =
        canvas.height;

    const centerY =
        height / 2;


    // --------------------------------------
    // Canvas初期化
    // --------------------------------------
    ctx.clearRect(
        0,
        0,
        width,
        height
    );


    // --------------------------------------
    // 背景
    // --------------------------------------
    ctx.fillStyle =
        "#fafafa";

    ctx.fillRect(
        0,
        0,
        width,
        height
    );


    // --------------------------------------
    // OCR妨害用文字
    // 紛らわしい文字は除外
    // --------------------------------------
    const noiseChars =
        "ABCDEFGHJKLMNPQRSTUVWXYZ" +
        "abcdefghijkmnopqrstuvwxyz" +
        "23456789";


    // --------------------------------------
    // 全体の薄いダミー文字
    // --------------------------------------
    for (let i = 0; i < 45; i++) {

        ctx.save();

        const fontSize =
            10 +
            Math.random() * 6;

        ctx.font =
            `${fontSize}px monospace`;

        ctx.globalAlpha =
            0.035 +
            Math.random() * 0.07;

        ctx.fillStyle =
            "#000";

        ctx.translate(
            Math.random() * width,
            Math.random() * height
        );

        ctx.rotate(
            Math.random() * 0.8 -
            0.4
        );

        ctx.fillText(
            noiseChars[
            Math.floor(
                Math.random() *
                noiseChars.length
            )
            ],
            0,
            0
        );

        ctx.restore();
    }


    // --------------------------------------
    // 中央付近のダミー文字
    // --------------------------------------
    for (let i = 0; i < 16; i++) {

        ctx.save();

        const fontSize =
            16 +
            Math.random() * 9;

        const bold =
            Math.random() > 0.55
                ? "bold "
                : "";

        ctx.font =
            `${bold}${fontSize}px monospace`;

        ctx.globalAlpha =
            0.08 +
            Math.random() * 0.10;

        ctx.fillStyle =
            "#000";

        ctx.translate(
            35 +
            Math.random() *
            (width - 70),

            centerY +
            Math.random() * 44 -
            22
        );

        ctx.rotate(
            Math.random() * 0.55 -
            0.275
        );

        ctx.fillText(
            noiseChars[
            Math.floor(
                Math.random() *
                noiseChars.length
            )
            ],
            0,
            0
        );

        ctx.restore();
    }


    // --------------------------------------
    // 全体のランダム曲線
    // --------------------------------------
    for (let i = 0; i < 18; i++) {

        ctx.beginPath();

        ctx.moveTo(
            Math.random() * width,
            Math.random() * height
        );

        ctx.bezierCurveTo(
            Math.random() * width,
            Math.random() * height,

            Math.random() * width,
            Math.random() * height,

            Math.random() * width,
            Math.random() * height
        );

        ctx.strokeStyle =
            `rgba(0,0,0,${0.04 +
            Math.random() * 0.08
            })`;

        ctx.lineWidth =
            0.5 +
            Math.random() * 1.2;

        ctx.stroke();
    }


    // --------------------------------------
    // パスワード領域付近の曲線
    // --------------------------------------
    for (let i = 0; i < 6; i++) {

        const y =
            centerY +
            Math.random() * 30 -
            15;

        ctx.beginPath();

        ctx.moveTo(
            25,
            y
        );

        ctx.bezierCurveTo(
            width * 0.30,
            y +
            Math.random() * 20 -
            10,

            width * 0.70,
            y +
            Math.random() * 20 -
            10,

            width - 25,
            y +
            Math.random() * 14 -
            7
        );

        ctx.strokeStyle =
            `rgba(0,0,0,${0.07 +
            Math.random() * 0.08
            })`;

        ctx.lineWidth =
            0.7 +
            Math.random() * 1.0;

        ctx.stroke();
    }


    // --------------------------------------
    // 斜め妨害線
    // --------------------------------------
    for (let i = 0; i < 7; i++) {

        const startX =
            20 +
            Math.random() *
            (width - 40);

        const startY =
            centerY -
            25 +
            Math.random() * 18;

        const direction =
            Math.random() > 0.5
                ? 1
                : -1;

        ctx.beginPath();

        ctx.moveTo(
            startX,
            startY
        );

        ctx.lineTo(
            startX +
            direction *
            (
                30 +
                Math.random() * 65
            ),

            centerY +
            15 +
            Math.random() * 18
        );

        ctx.strokeStyle =
            `rgba(0,0,0,${0.06 +
            Math.random() * 0.09
            })`;

        ctx.lineWidth =
            0.6 +
            Math.random();

        ctx.stroke();
    }

    // --------------------------------------
    // 縦寄りの妨害線
    // --------------------------------------
    for (let i = 0; i < 5; i++) {

        const x =
            width * 0.20 +
            Math.random() * width * 0.60;

        const topX =
            x +
            Math.random() * 12 -
            6;

        const bottomX =
            x +
            Math.random() * 12 -
            6;

        ctx.beginPath();

        ctx.moveTo(
            topX,
            centerY - 27
        );

        ctx.bezierCurveTo(
            x + Math.random() * 10 - 5,
            centerY - 12,

            x + Math.random() * 10 - 5,
            centerY + 12,

            bottomX,
            centerY + 27
        );

        ctx.strokeStyle =
            `rgba(0,0,0,${0.07 +
            Math.random() * 0.07
            })`;

        ctx.lineWidth =
            0.6 +
            Math.random() * 0.6;

        ctx.stroke();
    }


    // --------------------------------------
    // 短い線分ノイズ
    // --------------------------------------
    for (let i = 0; i < 35; i++) {

        const x =
            Math.random() * width;

        const y =
            Math.random() * height;

        const length =
            5 +
            Math.random() * 22;

        const angle =
            Math.random() *
            Math.PI;

        ctx.beginPath();

        ctx.moveTo(
            x,
            y
        );

        ctx.lineTo(
            x +
            Math.cos(angle) *
            length,

            y +
            Math.sin(angle) *
            length
        );

        ctx.strokeStyle =
            `rgba(0,0,0,${0.025 +
            Math.random() * 0.06
            })`;

        ctx.lineWidth =
            0.4 +
            Math.random() * 0.7;

        ctx.stroke();
    }


    // --------------------------------------
    // 点ノイズ
    // --------------------------------------
    for (let i = 0; i < 80; i++) {

        ctx.beginPath();

        ctx.arc(
            Math.random() * width,
            Math.random() * height,

            0.3 +
            Math.random() * 0.8,

            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            `rgba(0,0,0,${0.025 +
            Math.random() * 0.07
            })`;

        ctx.fill();
    }


    // --------------------------------------
    // セッション識別用透かし
    // --------------------------------------
    if (token) {

        const shortToken =
            token
                .slice(0, 8)
                .toUpperCase();

        const watermark =
            `CADENCE-${shortToken}`;

        const positions = [
            {
                x: width * 0.18,
                y: height * 0.20,
                angle: -0.20
            },
            {
                x: width * 0.50,
                y: height * 0.77,
                angle: 0.10
            },
            {
                x: width * 0.82,
                y: height * 0.25,
                angle: 0.20
            }
        ];

        for (
            const pos of positions
        ) {

            ctx.save();

            ctx.translate(
                pos.x,
                pos.y
            );

            ctx.rotate(
                pos.angle +
                Math.random() * 0.08 -
                0.04
            );

            ctx.font =
                "10px monospace";

            ctx.textAlign =
                "center";

            ctx.textBaseline =
                "middle";

            ctx.fillStyle =
                `rgba(0,0,0,${0.04 +
                Math.random() * 0.035
                })`;

            ctx.fillText(
                watermark,
                0,
                0
            );

            ctx.restore();
        }
    }


    // ======================================
    // 本物のZIPパスワード
    // ======================================

    const chars =
        [...password];

    const charSpacing =
        31;

    const passwordWidth =
        (
            chars.length - 1
        ) *
        charSpacing;

    const passwordStartX =
        width / 2 -
        passwordWidth / 2;


    // --------------------------------------
    // 本物を1文字ずつ描画
    // 上下・角度・横幅を少し変える
    // --------------------------------------
    chars.forEach(
        (
            char,
            index
        ) => {

            const x =
                passwordStartX +
                index *
                charSpacing +
                (
                    Math.random() * 4 -
                    2
                );

            const y =
                centerY +
                (
                    Math.random() * 10 -
                    5
                );

            const angle =
                Math.random() * 0.20 -
                0.10;

            const scaleX =
                0.88 +
                Math.random() * 0.24;

            const scaleY =
                0.94 +
                Math.random() * 0.12;

            const fontSize =
                25 +
                Math.random() * 4;

            ctx.save();

            ctx.translate(
                x,
                y
            );

            ctx.rotate(
                angle
            );

            ctx.scale(
                scaleX,
                scaleY
            );

            ctx.font =
                `bold ${fontSize}px monospace`;

            ctx.textAlign =
                "center";

            ctx.textBaseline =
                "middle";

            ctx.fillStyle =
                `rgba(0,0,0,${0.72 + Math.random() * 0.14
                })`;

            ctx.fillText(
                char,
                0,
                0
            );

            ctx.restore();
        }
    );


    // --------------------------------------
    // 本物を横切る妨害線
    // 本物描画後なので文字にも重なる
    // --------------------------------------
    for (let i = 0; i < 4; i++) {

        const y1 =
            centerY +
            Math.random() * 26 -
            13;

        const y2 =
            centerY +
            Math.random() * 26 -
            13;

        ctx.beginPath();

        ctx.moveTo(
            passwordStartX - 18,
            y1
        );

        ctx.lineTo(
            passwordStartX +
            passwordWidth +
            18,
            y2
        );

        ctx.strokeStyle =
            `rgba(0,0,0,${0.12 +
            Math.random() * 0.08
            })`;

        ctx.lineWidth =
            0.8 +
            Math.random() * 0.6;

        ctx.stroke();
    }


    // --------------------------------------
    // パスワード付近の濃いダミー文字
    // 最後に少数だけ重ねる
    // --------------------------------------
    for (let i = 0; i < 17; i++) {

        ctx.save();

        const x =
            passwordStartX -
            8 +
            Math.random() *
            (
                passwordWidth +
                16
            );

        const y =
            centerY +
            Math.random() * 34 -
            17;

        const fontSize =
            17 +
            Math.random() * 6;

        ctx.translate(
            x,
            y
        );

        ctx.rotate(
            Math.random() * 0.4 -
            0.2
        );

        ctx.font =
            `${fontSize}px monospace`;

        ctx.textAlign =
            "center";

        ctx.textBaseline =
            "middle";

        ctx.fillStyle =
            `rgba(0,0,0,${0.09 +
            Math.random() * 0.08
            })`;

        ctx.fillText(
            noiseChars[
            Math.floor(
                Math.random() *
                noiseChars.length
            )
            ],
            0,
            0
        );

        ctx.restore();
    }
}