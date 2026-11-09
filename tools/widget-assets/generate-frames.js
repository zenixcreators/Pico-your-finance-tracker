const fs = require('fs');
const path = require('path');

const outputDir = path.join(__dirname, '../../android/app/src/main/res/drawable');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const BODY_PATH = "M118 290C112 230 128 168 146 118C176 128 206 146 222 160C234 158 246 158 258 160C274 146 304 128 334 118C352 168 368 230 362 290C358 340 320 372 240 372C160 372 122 340 118 290Z";

// Bolder 1.5x star
const STAR_PATH = "M360 95 L368.5 120 L392 128 L368.5 136 L360 161 L351.5 136 L328 128 L351.5 120 Z";

// Bold, thick, highly visible question mark glyph
const QUESTION_PATH = "M350 145 C350 126 366 110 386 110 C406 110 422 126 422 145 C422 162 411 172 399 180 C391 185 385 191 385 201 V208 H398 V201 C398 194 402 190 410 185 C425 175 436 162 436 145 C436 118 414 96 386 96 C358 96 336 118 336 145 H350 Z M383 218 H399 V234 H383 Z";

function getEllipsePath(cx, cy, rx, ry) {
  return `M ${cx - rx},${cy} a ${rx},${ry} 0 1,0 ${rx * 2},0 a ${rx},${ry} 0 1,0 -${rx * 2},0`;
}

function buildVectorXml({
  rot = 0,
  transX = 0,
  transY = 0,
  eyesType = "open", // "open", "half", "closed", "blink"
  eyesShiftX = 0,
  mouthType = "smile", // "smile", "wavy", "frown", "flat"
  hasStar = false,
  hasQuestion = false,
  questionTransY = 0,
  hasBrows = false,
  browsType = "angry" // "angry", "unsure"
}) {
  let eyesXml = "";
  if (eyesType === "closed") {
    eyesXml = `
        <path
            android:strokeColor="#FFFFFF"
            android:strokeWidth="9"
            android:strokeLineCap="round"
            android:pathData="M185 252 Q200 262 215 252 M265 252 Q280 262 295 252" />`;
  } else {
    let rx = 16;
    let ry = eyesType === "blink" ? 1.5 : eyesType === "half" ? 8.5 : 16;
    let cy1 = eyesType === "half" ? 260 : 252;
    let cy2 = cy1;
    let cx1 = 200 + eyesShiftX;
    let cx2 = 280 + eyesShiftX;
    eyesXml = `
        <path
            android:fillColor="#FFFFFF"
            android:pathData="${getEllipsePath(cx1, cy1, rx, ry)} ${getEllipsePath(cx2, cy2, rx, ry)}" />`;
  }

  let mouthXml = "";
  if (mouthType === "smile") {
    mouthXml = `
        <path
            android:strokeColor="#FFFFFF"
            android:strokeWidth="9"
            android:strokeLineCap="round"
            android:pathData="M220 292 Q240 310 260 292" />`;
  } else if (mouthType === "wavy") {
    mouthXml = `
        <path
            android:strokeColor="#FFFFFF"
            android:strokeWidth="9"
            android:strokeLineCap="round"
            android:pathData="M220 302 Q230 290 240 302 T260 302" />`;
  } else if (mouthType === "frown") {
    mouthXml = `
        <path
            android:strokeColor="#FFFFFF"
            android:strokeWidth="9"
            android:strokeLineCap="round"
            android:pathData="M220 310 Q240 290 260 310" />`;
  } else if (mouthType === "flat") {
    mouthXml = `
        <path
            android:strokeColor="#FFFFFF"
            android:strokeWidth="9"
            android:strokeLineCap="round"
            android:pathData="M228 292 L252 292" />`;
  }

  let browsXml = "";
  if (hasBrows) {
    if (browsType === "angry") {
      browsXml = `
        <path
            android:strokeColor="#FFFFFF"
            android:strokeWidth="10"
            android:strokeLineCap="round"
            android:pathData="M174 226 L222 244 M306 226 L258 244" />`;
    } else if (browsType === "unsure") {
      browsXml = `
        <path
            android:strokeColor="#FFFFFF"
            android:strokeWidth="10"
            android:strokeLineCap="round"
            android:pathData="M260 222 L294 210" />`;
    }
  }

  let starXml = hasStar ? `
        <path
            android:fillColor="#E0A800"
            android:pathData="${STAR_PATH}" />` : "";

  let questionXml = hasQuestion ? `
        <group android:translateY="${questionTransY}">
            <path
                android:fillColor="#E0A800"
                android:pathData="${QUESTION_PATH}" />
        </group>` : "";

  return `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="100dp"
    android:height="100dp"
    android:viewportWidth="100"
    android:viewportHeight="100">
    <group
        android:translateX="-22.0"
        android:translateY="-23.5"
        android:scaleX="0.30"
        android:scaleY="0.30">
        <!-- Rim Crescent -->
        <group
            android:translateX="13"
            android:translateY="17">
            <path
                android:pathData="${BODY_PATH}">
                <aapt:attr name="android:fillColor">
                    <gradient
                        android:type="linear"
                        android:startX="118"
                        android:startY="118"
                        android:endX="362"
                        android:endY="372">
                        <item android:offset="0.0" android:color="#FFFF8AD8" />
                        <item android:offset="1.0" android:color="#FF5FE3FF" />
                    </gradient>
                </aapt:attr>
            </path>
        </group>

        <!-- Body & Face Group -->
        <group
            android:pivotX="240"
            android:pivotY="372"
            android:rotation="${rot}"
            android:translateX="${transX}"
            android:translateY="${transY}">
            <!-- Body -->
            <path
                android:fillColor="#17131F"
                android:pathData="${BODY_PATH}" />

            <!-- Face features -->
            ${eyesXml}
            ${browsXml}
            ${mouthXml}
            ${starXml}
            ${questionXml}
        </group>
    </group>
</vector>
`;
}

// Generate HAPPY frames
const happyConfigs = [
  { transY: 0, eyesType: "open" },
  { transY: -7, eyesType: "open" },
  { transY: -12, eyesType: "open" },
  { transY: -7, eyesType: "open" },
  { transY: 0, eyesType: "open" },
  { transY: 0, eyesType: "open" },
  { transY: 0, eyesType: "blink" }
];

happyConfigs.forEach((cfg, idx) => {
  const xml = buildVectorXml({
    transY: cfg.transY,
    eyesType: cfg.eyesType,
    mouthType: "smile",
    hasStar: true
  });
  fs.writeFileSync(path.join(outputDir, `cat_happy_frame_${idx}.xml`), xml, 'utf8');
});

// Generate UNSURE frames
const unsureConfigs = [
  { rot: -6, eyesShiftX: -10, questionTransY: 0, eyesType: "open" },
  { rot: 0, eyesShiftX: 0, questionTransY: -10, eyesType: "open" },
  { rot: 6, eyesShiftX: 10, questionTransY: -20, eyesType: "open" },
  { rot: 0, eyesShiftX: 0, questionTransY: -10, eyesType: "open" },
  { rot: -6, eyesShiftX: -10, questionTransY: 0, eyesType: "open" },
  { rot: 0, eyesShiftX: 0, questionTransY: 0, eyesType: "blink" }
];

unsureConfigs.forEach((cfg, idx) => {
  const xml = buildVectorXml({
    rot: cfg.rot,
    eyesShiftX: cfg.eyesShiftX,
    eyesType: cfg.eyesType,
    mouthType: "wavy",
    hasQuestion: true,
    questionTransY: cfg.questionTransY,
    hasBrows: true,
    browsType: "unsure"
  });
  fs.writeFileSync(path.join(outputDir, `cat_unsure_frame_${idx}.xml`), xml, 'utf8');
});

// Generate OVER frames
const overConfigs = [
  { rot: 0, eyesType: "half" },
  { rot: -9, eyesType: "half" },
  { rot: 9, eyesType: "half" },
  { rot: -7, eyesType: "half" },
  { rot: 7, eyesType: "half" },
  { rot: 0, eyesType: "half" },
  { rot: 0, eyesType: "half" },
  { rot: 0, eyesType: "half" },
  { rot: 0, eyesType: "half" },
  { rot: 0, eyesType: "blink" }
];

overConfigs.forEach((cfg, idx) => {
  const xml = buildVectorXml({
    rot: cfg.rot,
    eyesType: cfg.eyesType,
    mouthType: "frown",
    hasBrows: true,
    browsType: "angry"
  });
  fs.writeFileSync(path.join(outputDir, `cat_over_frame_${idx}.xml`), xml, 'utf8');
});

// Generate PRIVATE frame
const privateXml = buildVectorXml({
  eyesType: "closed",
  mouthType: "flat"
});
fs.writeFileSync(path.join(outputDir, `cat_private.xml`), privateXml, 'utf8');

// Generate NOLIMIT frame
const noLimitXml = buildVectorXml({
  eyesType: "open",
  mouthType: "smile"
});
fs.writeFileSync(path.join(outputDir, `cat_nolimit.xml`), noLimitXml, 'utf8');

console.log("Cat frame drawables generated successfully!");
