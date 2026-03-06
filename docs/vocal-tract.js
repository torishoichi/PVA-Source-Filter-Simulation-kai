/**
 * Vocal Tract Visualization Engine
 * =================================
 * Pink Trombone の声道描画ロジックを PVA に移植。
 * データは vocal-tract-data.js (VocalTractData) から読み込む。
 *
 * 依存: VocalTractData (global)
 */

/* global VocalTractData */

// =============================================
// Vocal Tract Model (data structure only)
// =============================================
const VocalTract = {
    n: 44,
    bladeStart: 10,
    tipStart: 32,
    lipStart: 39,
    diameter: null,
    restDiameter: null,
    targetDiameter: null,
    noseDiameter: null,
    noseLength: 28,
    noseStart: 17, // n - noseLength + 1

    tongueIndex: 12.9,
    tongueDiameter: 2.43,
    velumTarget: 0.01,

    init() {
        const c = VocalTractData.tractConstants;
        this.n = c.n;
        this.bladeStart = Math.floor(c.bladeStart * this.n / 44);
        this.tipStart = Math.floor(c.tipStart * this.n / 44);
        this.lipStart = Math.floor(c.lipStart * this.n / 44);
        this.noseLength = Math.floor(c.noseLength * this.n / 44);
        this.noseStart = this.n - this.noseLength + 1;

        this.diameter = new Float64Array(this.n);
        this.restDiameter = new Float64Array(this.n);
        this.targetDiameter = new Float64Array(this.n);

        // Initialize default diameters
        for (let i = 0; i < this.n; i++) {
            let d;
            if (i < 7 * this.n / 44 - 0.5) d = c.defaultDiameters.throat;
            else if (i < 12 * this.n / 44) d = c.defaultDiameters.body;
            else d = c.defaultDiameters.oral;
            this.diameter[i] = this.restDiameter[i] = this.targetDiameter[i] = d;
        }

        // Nose
        this.noseDiameter = new Float64Array(this.noseLength);
        for (let i = 0; i < this.noseLength; i++) {
            const dd = 2 * (i / this.noseLength);
            let d = dd < 1 ? 0.4 + 1.6 * dd : 0.5 + 1.5 * (2 - dd);
            this.noseDiameter[i] = Math.min(d, 1.9);
        }
        this.noseDiameter[0] = this.velumTarget;
    },

    // Set rest diameters based on tongue position
    setRestDiameter() {
        const tc = VocalTractData.tractConstants.tongueControl;
        for (let i = this.bladeStart; i < this.lipStart; i++) {
            const t = 1.1 * Math.PI * (this.tongueIndex - i) / (this.tipStart - this.bladeStart);
            const fixedTongueDiameter = 2 + (this.tongueDiameter - 2) / 1.5;
            const gridOffset = 1.7;
            let curve = (1.5 - fixedTongueDiameter + gridOffset) * Math.cos(t);
            if (i === this.bladeStart - 2 || i === this.lipStart - 1) curve *= 0.8;
            if (i === this.bladeStart || i === this.lipStart - 2) curve *= 0.94;
            this.restDiameter[i] = 1.5 - curve;
        }
    },

    // Apply target as rest + adjustments
    applyToTarget() {
        this.setRestDiameter();
        for (let i = 0; i < this.n; i++) {
            this.targetDiameter[i] = this.restDiameter[i];
        }
        this.noseDiameter[0] = this.velumTarget;
    },

    // Smooth transition: diameter → targetDiameter
    update(dt) {
        const speed = 15; // cm/s
        const amount = dt * speed;
        for (let i = 0; i < this.n; i++) {
            const d = this.diameter[i];
            const target = this.targetDiameter[i];
            if (d < target) {
                this.diameter[i] = Math.min(d + amount, target);
            } else {
                this.diameter[i] = Math.max(d - amount, target);
            }
        }
    },
};

// =============================================
// Formant → Tract Mapper
// Uses VocalTractData.formantBodyMap to convert
// F1-F5 values into vocal tract shape parameters
// =============================================
const FormantToTractMapper = {
    // Linearly interpolate val from [a1,a2] to [b1,b2]
    _lerp(val, a1, a2, b1, b2) {
        const t = Math.max(0, Math.min(1, (val - a1) / (a2 - a1)));
        return b1 + t * (b2 - b1);
    },

    update(f1, f2, f3, f4, f5, nasalance) {
        const map = VocalTractData.formantBodyMap;

        // F1 → Jaw / lip opening (affects lip segments)
        if (map.f1) {
            const lipDiam = this._lerp(
                f1,
                map.f1.freqRange[0], map.f1.freqRange[1],
                map.f1.diameterRange[0], map.f1.diameterRange[1]
            );
            const range = map.f1.tractSegmentRange;
            for (let i = range[0]; i <= range[1] && i < VocalTract.n; i++) {
                // Gradual transition from body diameter to lip diameter
                const factor = (i - range[0]) / (range[1] - range[0]);
                VocalTract.restDiameter[i] = VocalTract.restDiameter[i] * (1 - factor * 0.5) + lipDiam * factor * 0.5;
            }
        }

        // F2 → Tongue front/back position
        if (map.f2) {
            VocalTract.tongueIndex = this._lerp(
                f2,
                map.f2.freqRange[0], map.f2.freqRange[1],
                map.f2.indexRange[0], map.f2.indexRange[1]
            );
        }

        // F3 → Tongue height/shape
        if (map.f3) {
            VocalTract.tongueDiameter = this._lerp(
                f3,
                map.f3.freqRange[0], map.f3.freqRange[1],
                map.f3.diameterRange[0], map.f3.diameterRange[1]
            );
        }

        // Nasalance → velum opening
        if (nasalance !== undefined && nasalance > 0) {
            VocalTract.velumTarget = 0.01 + nasalance * 0.39; // 0..0.4
        } else {
            VocalTract.velumTarget = 0.01;
        }

        // Re-compute rest diameters with new tongue params, then apply lip overrides
        VocalTract.applyToTarget();
    },

    // Direct set from a preset's tract shape
    applyPresetShape(tractShape) {
        if (!tractShape) return;
        if (tractShape.tongueIndex !== undefined) VocalTract.tongueIndex = tractShape.tongueIndex;
        if (tractShape.tongueDiameter !== undefined) VocalTract.tongueDiameter = tractShape.tongueDiameter;
        if (tractShape.velum !== undefined) VocalTract.velumTarget = tractShape.velum;

        VocalTract.applyToTarget();

        // Apply lip diameter override
        if (tractShape.lipDiameter !== undefined) {
            for (let i = VocalTract.lipStart; i < VocalTract.n; i++) {
                VocalTract.targetDiameter[i] = tractShape.lipDiameter;
            }
        }
    },
};

// =============================================
// Vocal Tract UI — Canvas Renderer
// Adapted from Pink Trombone's tract-ui.js
// Renders into a provided Canvas context
// =============================================
const VocalTractUI = {
    // Cached config from VocalTractData
    _cfg: null,

    // Target ghost shape (for coaching overlay)
    ghostDiameter: null,
    ghostTongueIndex: 0,
    ghostTongueDiameter: 0,
    showGhost: false,

    init() {
        this._cfg = VocalTractData.tractConstants.ui;
        this.ghostDiameter = new Float64Array(VocalTract.n);
    },

    // Convert tract index + diameter to canvas X,Y (semi-circular layout)
    _toXY(i, d, w, h) {
        const cfg = this._cfg;
        // Scale to canvas size (original Pink Trombone was 600×600)
        const scaleX = w / 600;
        const scaleY = h / 600;
        const originX = cfg.originX * scaleX;
        const originY = cfg.originY * scaleY;
        const radius = cfg.radius * Math.min(scaleX, scaleY);
        const scale = cfg.scale * Math.min(scaleX, scaleY);

        const angle = cfg.angleOffset + i * cfg.angleScale * Math.PI / (VocalTract.lipStart - 1);
        const r = radius - scale * d;
        return {
            x: originX - r * Math.cos(angle),
            y: originY - r * Math.sin(angle)
        };
    },

    // Main draw function
    draw(ctx, width, height) {
        if (!this._cfg) this.init();

        ctx.clearRect(0, 0, width, height);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const scaleF = Math.min(width, height) / 600;

        // Draw background labels
        this._drawLabels(ctx, width, height, scaleF);

        // Draw ghost shape (target) if active
        if (this.showGhost && this.ghostDiameter) {
            this._drawTractShape(ctx, width, height, this.ghostDiameter, this._cfg.ghostColor, this._cfg.ghostLineColor, 0.4, true);
        }

        // Draw current tract shape
        this._drawTractShape(ctx, width, height, VocalTract.diameter, this._cfg.fillColorDark, this._cfg.lineColorDark, 1.0);

        // Draw nose
        this._drawNose(ctx, width, height);

        // Draw tongue control indicator
        this._drawTongueIndicator(ctx, width, height, scaleF);

        // Draw IPA vowel markers
        this._drawVowelPositions(ctx, width, height, scaleF);
    },

    _drawTractShape(ctx, w, h, diameterArray, fillColor, lineColor, alpha, isGhost = false) {
        ctx.save();
        ctx.globalAlpha = alpha;

        // Fill
        ctx.beginPath();
        ctx.fillStyle = fillColor;
        const startPt = this._toXY(1, diameterArray[1] || 0, w, h);
        ctx.moveTo(startPt.x, startPt.y);
        for (let i = 2; i < VocalTract.n; i++) {
            const pt = this._toXY(i, diameterArray[i], w, h);
            ctx.lineTo(pt.x, pt.y);
        }
        // Close along center line
        for (let i = VocalTract.n - 1; i >= 2; i--) {
            const pt = this._toXY(i, 0, w, h);
            ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.fill();

        // Outline - upper
        if (isGhost) {
            ctx.globalAlpha = 0.8;
            ctx.setLineDash([6, 6]);
            ctx.lineWidth = Math.max(2.5, 3.5 * Math.min(w, h) / 600);
        } else {
            ctx.globalAlpha = 1.0;
            ctx.setLineDash([]);
            ctx.lineWidth = Math.max(2, 3 * Math.min(w, h) / 600);
        }

        ctx.beginPath();
        ctx.strokeStyle = lineColor;
        const first = this._toXY(1, diameterArray[1] || 0, w, h);
        ctx.moveTo(first.x, first.y);
        for (let i = 2; i < VocalTract.n; i++) {
            const pt = this._toXY(i, diameterArray[i], w, h);
            ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();

        // Outline - lower (center line)
        ctx.beginPath();
        const lowerStart = this._toXY(1, 0, w, h);
        ctx.moveTo(lowerStart.x, lowerStart.y);

        // Before velum
        for (let i = 2; i <= VocalTract.noseStart - 2; i++) {
            const pt = this._toXY(i, 0, w, h);
            ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();

        // After velum
        const velumDiam = VocalTract.noseDiameter[0];
        const velumAngle = velumDiam * 4;
        ctx.beginPath();
        const afterVelum = this._toXY(VocalTract.noseStart + Math.ceil(velumAngle) - 2, 0, w, h);
        ctx.moveTo(afterVelum.x, afterVelum.y);
        for (let i = VocalTract.noseStart + Math.ceil(velumAngle) - 1; i < VocalTract.n; i++) {
            const pt = this._toXY(i, 0, w, h);
            ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();

        ctx.restore();
    },

    _drawNose(ctx, w, h) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        const noseOff = this._cfg.noseOffset;

        // Nose fill
        ctx.beginPath();
        ctx.fillStyle = this._cfg.fillColorDark;
        const ns = this._toXY(VocalTract.noseStart, -noseOff, w, h);
        ctx.moveTo(ns.x, ns.y);
        for (let i = 1; i < VocalTract.noseLength; i++) {
            const pt = this._toXY(i + VocalTract.noseStart, -noseOff - VocalTract.noseDiameter[i] * 0.9, w, h);
            ctx.lineTo(pt.x, pt.y);
        }
        for (let i = VocalTract.noseLength - 1; i >= 1; i--) {
            const pt = this._toXY(i + VocalTract.noseStart, -noseOff, w, h);
            ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.fill();

        // Nose outline
        ctx.beginPath();
        ctx.lineWidth = Math.max(2, 3 * Math.min(w, h) / 600);
        ctx.strokeStyle = this._cfg.lineColorDark;
        const nsLine = this._toXY(VocalTract.noseStart, -noseOff, w, h);
        ctx.moveTo(nsLine.x, nsLine.y);
        for (let i = 1; i < VocalTract.noseLength; i++) {
            const pt = this._toXY(i + VocalTract.noseStart, -noseOff - VocalTract.noseDiameter[i] * 0.9, w, h);
            ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();

        ctx.restore();
    },

    _drawTongueIndicator(ctx, w, h, scaleF) {
        const pt = this._toXY(VocalTract.tongueIndex, VocalTract.tongueDiameter, w, h);
        const r = 12 * scaleF;

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, 2 * Math.PI);
        ctx.strokeStyle = this._cfg.lineColorDark;
        ctx.lineWidth = Math.max(2, 3 * scaleF);
        ctx.globalAlpha = 0.7;
        ctx.stroke();
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = this._cfg.lineColorDark;
        ctx.fill();
        ctx.globalAlpha = 1.0;
    },

    _drawLabels(ctx, w, h, scaleF) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = `${Math.round(13 * scaleF)}px 'Inter', Arial, sans-serif`;
        ctx.textAlign = 'center';

        // Throat
        const throat = this._toXY(VocalTract.n * 0.10, 0.425, w, h);
        ctx.fillText('throat', throat.x, throat.y);

        // Oral cavity
        const oral1 = this._toXY(VocalTract.n * 0.6, 0.9, w, h);
        ctx.fillText('oral', oral1.x, oral1.y);
        const oral2 = this._toXY(VocalTract.n * 0.7, 0.9, w, h);
        ctx.fillText('cavity', oral2.x, oral2.y);

        // Nasal
        const nasal1 = this._toXY(VocalTract.n * 0.71, -1.8, w, h);
        ctx.fillText('nasal', nasal1.x, nasal1.y);
        const nasal2 = this._toXY(VocalTract.n * 0.71, -1.3, w, h);
        ctx.fillText('cavity', nasal2.x, nasal2.y);

        // Lip
        const lip = this._toXY(VocalTract.n * 0.95, 0.8 + 0.8 * (VocalTract.diameter[VocalTract.n - 1] || 1.5), w, h);
        ctx.fillStyle = this._cfg.lineColorDark;
        ctx.fillText('lip', lip.x, lip.y);

        // Anatomical labels along the tract
        ctx.fillStyle = 'rgba(192, 112, 198, 0.5)';
        ctx.font = `${Math.round(11 * scaleF)}px 'Inter', Arial, sans-serif`;
        const sp = this._toXY(VocalTract.n * 0.44, -0.28, w, h);
        ctx.fillText('soft', sp.x, sp.y);
        const sp2 = this._toXY(VocalTract.n * 0.51, -0.28, w, h);
        ctx.fillText('palate', sp2.x, sp2.y);
        const hp = this._toXY(VocalTract.n * 0.77, -0.28, w, h);
        ctx.fillText('hard', hp.x, hp.y);
        const hp2 = this._toXY(VocalTract.n * 0.84, -0.28, w, h);
        ctx.fillText('palate', hp2.x, hp2.y);

        ctx.restore();
    },

    _drawVowelPositions(ctx, w, h, scaleF) {
        const shapes = VocalTractData.vowelTractShapes;
        if (!shapes) return;

        ctx.save();
        ctx.fillStyle = 'rgba(192, 112, 198, 0.35)';
        ctx.font = `${Math.round(16 * scaleF)}px Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (const [ipa, shape] of Object.entries(shapes)) {
            const pt = this._toXY(shape.tongueIndex, shape.tongueDiameter, w, h);
            ctx.fillText(ipa, pt.x, pt.y);
        }

        ctx.restore();
    },

    // Set ghost target shape from a preset
    setGhostFromPreset(presetKey) {
        const preset = VocalTractData.targetPresets[presetKey];
        if (!preset || !preset.tract) {
            this.showGhost = false;
            return;
        }

        this.showGhost = true;
        this.ghostTongueIndex = preset.tract.tongueIndex;
        this.ghostTongueDiameter = preset.tract.tongueDiameter;

        // Compute ghost diameters using the tongue params
        const tc = VocalTractData.tractConstants.tongueControl;
        for (let i = 0; i < VocalTract.n; i++) {
            // Start with default
            let d;
            if (i < 7 * VocalTract.n / 44 - 0.5) d = VocalTractData.tractConstants.defaultDiameters.throat;
            else if (i < 12 * VocalTract.n / 44) d = VocalTractData.tractConstants.defaultDiameters.body;
            else d = VocalTractData.tractConstants.defaultDiameters.oral;
            this.ghostDiameter[i] = d;
        }

        // Apply tongue shape
        for (let i = VocalTract.bladeStart; i < VocalTract.lipStart; i++) {
            const t = 1.1 * Math.PI * (this.ghostTongueIndex - i) / (VocalTract.tipStart - VocalTract.bladeStart);
            const fixedTD = 2 + (this.ghostTongueDiameter - 2) / 1.5;
            const gridOffset = 1.7;
            let curve = (1.5 - fixedTD + gridOffset) * Math.cos(t);
            if (i === VocalTract.bladeStart - 2 || i === VocalTract.lipStart - 1) curve *= 0.8;
            if (i === VocalTract.bladeStart || i === VocalTract.lipStart - 2) curve *= 0.94;
            this.ghostDiameter[i] = 1.5 - curve;
        }

        // Apply lip diameter
        if (preset.tract.lipDiameter !== undefined) {
            for (let i = VocalTract.lipStart; i < VocalTract.n; i++) {
                this.ghostDiameter[i] = preset.tract.lipDiameter;
            }
        }
    },

    clearGhost() {
        this.showGhost = false;
    },
};
