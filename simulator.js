// PLC NEXUS – Interactive Ladder Logic Simulator
// 1) Start/Stop Motor, 2) Bottle Counting (C0 K10 + T0 K30), 3) TON Timer (5s Delay), 4) Forward/Reverse
(() => {
    // =================================
    // TAB SWITCHING
    // =================================
    const tabs = document.querySelectorAll(".sim-tab");
    const panels = document.querySelectorAll(".sim-panel");

    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            tabs.forEach((t) => t.classList.remove("active"));
            panels.forEach((p) => (p.hidden = true));

            tab.classList.add("active");
            document.getElementById(tab.dataset.target).hidden = false;
        });
    });

    function setState(element, isOn, customClass = "on") {
        element.textContent = isOn ? "ON" : "OFF";
        element.classList.toggle(customClass, isOn);
    }

    // =================================
    // SIMULATOR 1: START / STOP MOTOR
    // =================================
    let motorRunning = false;
    let startPressed = false;
    let stopHealthy = true;

    const startInput = document.getElementById("start-input");
    const stopInput = document.getElementById("stop-input");
    const motorOutput = document.getElementById("motor-output");
    const message = document.getElementById("sim-message");
    const startButton = document.getElementById("start-btn");

    const startHl = document.getElementById("start-hl");
    const holdHl = document.getElementById("hold-hl");
    const stopHl = document.getElementById("stop-hl");
    const motorHl = document.getElementById("motor-hl");

    function renderMotor() {
        setState(startInput, startPressed);
        setState(stopInput, stopHealthy);
        setState(motorOutput, motorRunning);

        startHl.classList.toggle("active", startPressed);
        holdHl.classList.toggle("active", motorRunning);
        stopHl.classList.toggle("active", stopHealthy);
        motorHl.classList.toggle("active", motorRunning);

        startButton.disabled = motorRunning;
    }

    document.getElementById("start-btn").addEventListener("click", () => {
        startPressed = true;
        if (stopHealthy) {
            motorRunning = true;
            message.textContent = "START command received. Y0 MOTOR is ON and the holding contact is latched.";
        }
        renderMotor();
        window.setTimeout(() => {
            startPressed = false;
            renderMotor();
        }, 300);
    });

    document.getElementById("stop-btn").addEventListener("click", () => {
        stopHealthy = false;
        motorRunning = false;
        message.textContent = "STOP command received. The NC stop permissive opened and Y0 MOTOR is OFF.";
        renderMotor();
        window.setTimeout(() => {
            stopHealthy = true;
            renderMotor();
        }, 500);
    });

    document.getElementById("reset-btn").addEventListener("click", () => {
        motorRunning = false;
        startPressed = false;
        stopHealthy = true;
        message.textContent = "Simulator reset. Motor output is OFF. Press START to run again.";
        renderMotor();
    });

    renderMotor();

    // =================================
    // SIMULATOR 2: BOTTLE COUNTING
    // =================================
    const PRESET_COUNT = 10;
    const HOOTER_DURATION_MS = 3000;

    let bcRunning = false;
    let bcStartPulse = false;
    let bcStopHealthy = true;
    let bcSensorPulse = false;
    let bcCount = 0;
    let bcDone = false;
    let bcHooterOn = false;
    let bcTimerDone = false;
    let bcElapsedMs = 0;
    let bcTimerInterval = null;

    const bcConveyorEl = document.getElementById("bc-conveyor");
    const bcCountEl = document.getElementById("bc-count");
    const bcHooterEl = document.getElementById("bc-hooter");
    const bcMsgEl = document.getElementById("bc-message");

    const bcStartBtn = document.getElementById("bc-start-btn");
    const bcSensorBtn = document.getElementById("bc-sensor-btn");

    const bcX0Hl = document.getElementById("bc-x0-hl");
    const bcHoldHl = document.getElementById("bc-hold-hl");
    const bcX1Hl = document.getElementById("bc-x1-hl");
    const bcC0NcHl = document.getElementById("bc-c0nc-hl");
    const bcY0Hl = document.getElementById("bc-y0-hl");
    const bcX2Hl = document.getElementById("bc-x2-hl");
    const bcC0Box = document.getElementById("bc-c0-box");
    const bcC0SvgVal = document.getElementById("bc-c0-svg-val");
    const bcC0NoHl = document.getElementById("bc-c0no-hl");
    const bcT0NcHl = document.getElementById("bc-t0nc-hl");
    const bcT0Box = document.getElementById("bc-t0-box");
    const bcT0SvgVal = document.getElementById("bc-t0-svg-val");

    function clearHooterTimer() {
        if (bcTimerInterval) {
            window.clearInterval(bcTimerInterval);
            bcTimerInterval = null;
        }
    }

    function renderBottle() {
        setState(bcConveyorEl, bcRunning);
        bcCountEl.textContent = `${bcCount} / ${PRESET_COUNT}`;
        setState(bcHooterEl, bcHooterOn, "alarm");

        bcX0Hl.classList.toggle("active", bcStartPulse);
        bcHoldHl.classList.toggle("active", bcRunning);
        bcX1Hl.classList.toggle("active", bcStopHealthy);
        bcC0NcHl.classList.toggle("active", !bcDone);
        bcY0Hl.classList.toggle("active", bcRunning);

        bcX2Hl.classList.toggle("active", bcSensorPulse);
        bcC0Box.classList.toggle("active", bcDone);
        bcC0SvgVal.textContent = `PV: ${bcCount} / ${PRESET_COUNT}`;

        bcC0NoHl.classList.toggle("active", bcDone);
        bcT0NcHl.classList.toggle("active", !bcTimerDone);
        bcT0Box.classList.toggle("active", bcHooterOn);
        bcT0SvgVal.textContent = `${(bcElapsedMs / 1000).toFixed(1)} s / 3.0 s`;

        bcStartBtn.disabled = bcRunning || bcDone;
        bcSensorBtn.disabled = !bcRunning || bcDone;
    }

    function startHooterTimer() {
        clearHooterTimer();
        bcHooterOn = true;
        bcTimerDone = false;
        bcElapsedMs = 0;

        bcTimerInterval = window.setInterval(() => {
            bcElapsedMs += 100;
            if (bcElapsedMs >= HOOTER_DURATION_MS) {
                bcElapsedMs = HOOTER_DURATION_MS;
                bcHooterOn = false;
                bcTimerDone = true;
                clearHooterTimer();
                bcMsgEl.textContent = "Timer T0 (K30) completed. Hooter Y1 turned OFF. Press RESET for next batch.";
            }
            renderBottle();
        }, 100);
    }

    bcStartBtn.addEventListener("click", () => {
        if (bcDone) return;
        bcStartPulse = true;
        if (bcStopHealthy) {
            bcRunning = true;
            bcMsgEl.textContent = "Conveyor Y0 is RUNNING. Click 'DETECT BOTTLE (X2)' to count bottles.";
        }
        renderBottle();
        window.setTimeout(() => {
            bcStartPulse = false;
            renderBottle();
        }, 250);
    });

    bcSensorBtn.addEventListener("click", () => {
        if (!bcRunning || bcDone) return;
        bcSensorPulse = true;
        bcCount++;

        if (bcCount >= PRESET_COUNT) {
            bcDone = true;
            bcRunning = false;
            bcMsgEl.textContent = "Count reached K10! Conveyor Y0 stopped and Hooter Y1 is ON for 3 seconds (T0).";
            startHooterTimer();
        } else {
            bcMsgEl.textContent = `Bottle detected! Counter C0 = ${bcCount} / ${PRESET_COUNT}.`;
        }

        renderBottle();
        window.setTimeout(() => {
            bcSensorPulse = false;
            renderBottle();
        }, 200);
    });

    document.getElementById("bc-stop-btn").addEventListener("click", () => {
        bcStopHealthy = false;
        bcRunning = false;
        bcMsgEl.textContent = "STOP (X1) pressed. Conveyor Y0 is OFF.";
        renderBottle();
        window.setTimeout(() => {
            bcStopHealthy = true;
            renderBottle();
        }, 450);
    });

    document.getElementById("bc-reset-btn").addEventListener("click", () => {
        clearHooterTimer();
        bcRunning = false;
        bcStartPulse = false;
        bcStopHealthy = true;
        bcSensorPulse = false;
        bcCount = 0;
        bcDone = false;
        bcHooterOn = false;
        bcTimerDone = false;
        bcElapsedMs = 0;
        bcMsgEl.textContent = "System reset. C0 = 0 and T0 = 0.0 s. Press START (X0) to run again.";
        renderBottle();
    });

    renderBottle();

    // =================================
    // SIMULATOR 3: TIMER LOGIC (TON 5s)
    // =================================
    const TON_PRESET_MS = 5000;

    let tonEnabled = false;
    let tonStartPulse = false;
    let tonStopHealthy = true;
    let tonElapsedMs = 0;
    let tonDone = false;
    let tonInterval = null;

    const tonEnableEl = document.getElementById("ton-enable");
    const tonElapsedEl = document.getElementById("ton-elapsed");
    const tonOutputEl = document.getElementById("ton-output");
    const tonMsgEl = document.getElementById("ton-message");
    const tonStartBtn = document.getElementById("ton-start-btn");

    const tonX0Hl = document.getElementById("ton-x0-hl");
    const tonHoldHl = document.getElementById("ton-hold-hl");
    const tonX1Hl = document.getElementById("ton-x1-hl");
    const tonT0Box = document.getElementById("ton-t0-box");
    const tonT0SvgVal = document.getElementById("ton-t0-svg-val");
    const tonT0NoHl = document.getElementById("ton-t0no-hl");
    const tonY0Hl = document.getElementById("ton-y0-hl");

    function clearTonTimer() {
        if (tonInterval) {
            window.clearInterval(tonInterval);
            tonInterval = null;
        }
    }

    function renderTon() {
        setState(tonEnableEl, tonEnabled);
        tonElapsedEl.textContent = `${(tonElapsedMs / 1000).toFixed(1)} s / 5.0 s`;
        setState(tonOutputEl, tonDone);

        tonX0Hl.classList.toggle("active", tonStartPulse);
        tonHoldHl.classList.toggle("active", tonEnabled);
        tonX1Hl.classList.toggle("active", tonStopHealthy);
        tonT0Box.classList.toggle("active", tonDone);
        tonT0SvgVal.textContent = `${(tonElapsedMs / 1000).toFixed(1)} s / 5.0 s`;
        tonT0NoHl.classList.toggle("active", tonDone);
        tonY0Hl.classList.toggle("active", tonDone);

        tonStartBtn.disabled = tonEnabled;
    }

    function stopAndResetTon() {
        clearTonTimer();
        tonEnabled = false;
        tonElapsedMs = 0;
        tonDone = false;
    }

    tonStartBtn.addEventListener("click", () => {
        if (tonEnabled) return;
        tonStartPulse = true;
        if (tonStopHealthy) {
            tonEnabled = true;
            tonElapsedMs = 0;
            tonDone = false;
            tonMsgEl.textContent = "M0 energized! Timer T0 (K50) is counting... Y0 will turn ON after 5.0 s.";

            clearTonTimer();
            tonInterval = window.setInterval(() => {
                tonElapsedMs += 100;
                if (tonElapsedMs >= TON_PRESET_MS) {
                    tonElapsedMs = TON_PRESET_MS;
                    tonDone = true;
                    clearTonTimer();
                    tonMsgEl.textContent = "5.0 seconds reached! T0 Done closed and Motor / Lamp (Y0) is now ON.";
                }
                renderTon();
            }, 100);
        }
        renderTon();
        window.setTimeout(() => {
            tonStartPulse = false;
            renderTon();
        }, 250);
    });

    document.getElementById("ton-stop-btn").addEventListener("click", () => {
        tonStopHealthy = false;
        stopAndResetTon();
        tonMsgEl.textContent = "STOP (X1) pressed. M0 dropped, T0 reset to 0.0 s, and Y0 is OFF.";
        renderTon();
        window.setTimeout(() => {
            tonStopHealthy = true;
            renderTon();
        }, 450);
    });

    document.getElementById("ton-reset-btn").addEventListener("click", () => {
        stopAndResetTon();
        tonStopHealthy = true;
        tonStartPulse = false;
        tonMsgEl.textContent = "Simulator reset. Press START (X0) to start the 5-second ON-Delay timer.";
        renderTon();
    });

    renderTon();

    // =================================
    // SIMULATOR 4: FORWARD / REVERSE
    // =================================
    const FR_DELAY_MS = 1000;

    let frX0 = false;
    let frX1 = false;
    let frX2 = false;
    let frY0 = false;
    let frY1 = false;
    let frT0Ms = 0;
    let frT1Ms = 0;
    let frT0Done = false;
    let frT1Done = false;
    let frInterval = null;

    const frFwdOut = document.getElementById("fr-fwd-out");
    const frRevOut = document.getElementById("fr-rev-out");
    const frTimerVal = document.getElementById("fr-timer-val");
    const frMsg = document.getElementById("fr-message");

    function clearFrTimer() {
        if (frInterval) {
            window.clearInterval(frInterval);
            frInterval = null;
        }
    }

    function renderFr() {
        setState(frFwdOut, frY0);
        setState(frRevOut, frY1);
        const activeMs = frT1Ms > 0 ? frT1Ms : frT0Ms;
        frTimerVal.textContent = `${(activeMs / 1000).toFixed(1)} s / 1.0 s`;

        document.getElementById("fr-x0-t0-hl").classList.toggle("active", frX0);
        document.getElementById("fr-t0-box").classList.toggle("active", frT0Done);
        document.getElementById("fr-t0-svg").textContent = `${(frT0Ms / 1000).toFixed(1)} s / 1.0 s`;
        document.getElementById("fr-t0no-hl").classList.toggle("active", frT0Done);
        document.getElementById("fr-y0hold-hl").classList.toggle("active", frY0);
        document.getElementById("fr-x1nc-hl").classList.toggle("active", !frX1);
        document.getElementById("fr-x2nc1-hl").classList.toggle("active", !frX2);
        document.getElementById("fr-y1nc-hl").classList.toggle("active", !frY1);
        document.getElementById("fr-y0-hl").classList.toggle("active", frY0);

        document.getElementById("fr-x1-t1-hl").classList.toggle("active", frX1);
        document.getElementById("fr-t1-box").classList.toggle("active", frT1Done);
        document.getElementById("fr-t1-svg").textContent = `${(frT1Ms / 1000).toFixed(1)} s / 1.0 s`;
        document.getElementById("fr-t1no-hl").classList.toggle("active", frT1Done);
        document.getElementById("fr-y1hold-hl").classList.toggle("active", frY1);
        document.getElementById("fr-x0nc-hl").classList.toggle("active", !frX0);
        document.getElementById("fr-x2nc2-hl").classList.toggle("active", !frX2);
        document.getElementById("fr-y0nc-hl").classList.toggle("active", !frY0);
        document.getElementById("fr-y1-hl").classList.toggle("active", frY1);
    }

    document.getElementById("fr-fwd-btn").addEventListener("click", () => {
        if (frY0) return;
        clearFrTimer();
        frX0 = true;
        frX1 = false;
        frX2 = false;
        frY1 = false; // X0 NC breaks Y1
        frT1Ms = 0;
        frT1Done = false;
        frT0Ms = 0;
        frT0Done = false;
        frMsg.textContent = "FORWARD (X0) pressed. Timer T0 (K10) counting 1.0 s before energizing Y0...";
        renderFr();

        frInterval = window.setInterval(() => {
            frT0Ms += 100;
            if (frT0Ms >= FR_DELAY_MS) {
                frT0Ms = FR_DELAY_MS;
                frT0Done = true;
                frY0 = true;
                clearFrTimer();
                frMsg.textContent = "1.0 s complete! Forward Contactor Y0 is ON and latched.";
                window.setTimeout(() => { frX0 = false; renderFr(); }, 300);
            }
            renderFr();
        }, 100);
    });

    document.getElementById("fr-rev-btn").addEventListener("click", () => {
        if (frY1) return;
        clearFrTimer();
        frX1 = true;
        frX0 = false;
        frX2 = false;
        frY0 = false; // X1 NC breaks Y0
        frT0Ms = 0;
        frT0Done = false;
        frT1Ms = 0;
        frT1Done = false;
        frMsg.textContent = "REVERSE (X1) pressed. Timer T1 (K10) counting 1.0 s before energizing Y1...";
        renderFr();

        frInterval = window.setInterval(() => {
            frT1Ms += 100;
            if (frT1Ms >= FR_DELAY_MS) {
                frT1Ms = FR_DELAY_MS;
                frT1Done = true;
                frY1 = true;
                clearFrTimer();
                frMsg.textContent = "1.0 s complete! Reverse Contactor Y1 is ON and latched.";
                window.setTimeout(() => { frX1 = false; renderFr(); }, 300);
            }
            renderFr();
        }, 100);
    });

    document.getElementById("fr-stop-btn").addEventListener("click", () => {
        clearFrTimer();
        frX2 = true;
        frX0 = false;
        frX1 = false;
        frY0 = false;
        frY1 = false;
        frT0Ms = 0;
        frT1Ms = 0;
        frT0Done = false;
        frT1Done = false;
        frMsg.textContent = "STOP (X2) pressed. Motor stopped and timers reset.";
        renderFr();
        window.setTimeout(() => { frX2 = false; renderFr(); }, 450);
    });

    document.getElementById("fr-reset-btn").addEventListener("click", () => {
        clearFrTimer();
        frX0 = frX1 = frX2 = frY0 = frY1 = frT0Done = frT1Done = false;
        frT0Ms = frT1Ms = 0;
        frMsg.textContent = "Simulator reset. Press FORWARD (X0) or REVERSE (X1) to start.";
        renderFr();
    });

    renderFr();
    // =================================
    // SIMULATOR 5: STAR-DELTA STARTER
    // =================================
    const SD_STAR_MS = 10000;
    const SD_GAP_MS = 1000;

    let sdX0 = false;
    let sdX1 = false;
    let sdY0 = false;
    let sdY1 = false;
    let sdY2 = false;
    let sdT0Ms = 0;
    let sdT1Ms = 0;
    let sdT0Done = false;
    let sdT1Done = false;
    let sdInterval = null;

    const sdMainOut = document.getElementById("sd-main-out");
    const sdStarOut = document.getElementById("sd-star-out");
    const sdDeltaOut = document.getElementById("sd-delta-out");
    const sdMsg = document.getElementById("sd-message");
    const sdStartBtn = document.getElementById("sd-start-btn");

    function clearSdTimer() {
        if (sdInterval) {
            window.clearInterval(sdInterval);
            sdInterval = null;
        }
    }

    function renderSd() {
        setState(sdMainOut, sdY0);
        setState(sdStarOut, sdY1);
        setState(sdDeltaOut, sdY2);

        document.getElementById("sd-x0-hl").classList.toggle("active", sdX0);
        document.getElementById("sd-y0hold-hl").classList.toggle("active", sdY0);
        document.getElementById("sd-x1nc1-hl").classList.toggle("active", !sdX1);
        document.getElementById("sd-t0-box").classList.toggle("active", sdT0Done);
        document.getElementById("sd-t0-svg").textContent = `${(sdT0Ms / 1000).toFixed(1)} s / 10.0 s`;

        document.getElementById("sd-y0no-hl").classList.toggle("active", sdY0);
        document.getElementById("sd-t0nc-hl").classList.toggle("active", !sdT0Done);
        document.getElementById("sd-y2nc-hl").classList.toggle("active", !sdY2);
        document.getElementById("sd-y1-hl").classList.toggle("active", sdY1);

        document.getElementById("sd-y1nc1-hl").classList.toggle("active", !sdY1);
        document.getElementById("sd-t0no-hl").classList.toggle("active", sdT0Done);
        document.getElementById("sd-t1-box").classList.toggle("active", sdT1Done);
        document.getElementById("sd-t1-svg").textContent = `${(sdT1Ms / 1000).toFixed(1)} s / 1.0 s`;

        document.getElementById("sd-t1no-hl").classList.toggle("active", sdT1Done);
        document.getElementById("sd-y2hold-hl").classList.toggle("active", sdY2);
        document.getElementById("sd-y1nc2-hl").classList.toggle("active", !sdY1);
        document.getElementById("sd-x1nc2-hl").classList.toggle("active", !sdX1);
        document.getElementById("sd-y2-hl").classList.toggle("active", sdY2);

        sdStartBtn.disabled = sdY0;
    }

    function stopResetSd() {
        clearSdTimer();
        sdX0 = false;
        sdY0 = false;
        sdY1 = false;
        sdY2 = false;
        sdT0Ms = 0;
        sdT1Ms = 0;
        sdT0Done = false;
        sdT1Done = false;
    }

    sdStartBtn.addEventListener("click", () => {
        if (sdY0) return;
        clearSdTimer();
        sdX0 = true;
        sdX1 = false;
        sdY0 = true;
        sdY1 = true;
        sdY2 = false;
        sdT0Ms = 0;
        sdT1Ms = 0;
        sdT0Done = false;
        sdT1Done = false;
        sdMsg.textContent = "STAR mode running: Main (Y0) & Star (Y1) are ON. T0 counting 10.0 s...";
        renderSd();

        window.setTimeout(() => { sdX0 = false; renderSd(); }, 300);

        sdInterval = window.setInterval(() => {
            if (!sdT0Done) {
                sdT0Ms += 100;
                if (sdT0Ms >= SD_STAR_MS) {
                    sdT0Ms = SD_STAR_MS;
                    sdT0Done = true;
                    sdY1 = false;
                    sdMsg.textContent = "Star (Y1) OFF! Changeover gap timer T1 counting 1.0 s before Delta...";
                }
            } else if (!sdT1Done) {
                sdT1Ms += 100;
                if (sdT1Ms >= SD_GAP_MS) {
                    sdT1Ms = SD_GAP_MS;
                    sdT1Done = true;
                    sdY2 = true;
                    clearSdTimer();
                    sdMsg.textContent = "DELTA mode running: Main (Y0) & Delta (Y2) are ON and latched.";
                }
            }
            renderSd();
        }, 100);
    });

    document.getElementById("sd-stop-btn").addEventListener("click", () => {
        sdX1 = true;
        stopResetSd();
        sdMsg.textContent = "STOP (X1) pressed. All contactors OFF and timers reset.";
        renderSd();
        window.setTimeout(() => { sdX1 = false; renderSd(); }, 450);
    });

    document.getElementById("sd-reset-btn").addEventListener("click", () => {
        sdX1 = false;
        stopResetSd();
        sdMsg.textContent = "Simulator reset. Press START (X0) to begin Star-Delta sequence.";
        renderSd();
    });

    renderSd();
    // =================================
    // SIMULATOR 6: AUTOMATIC DOOR
    // =================================
    const DR_HOLD_MS = 7000;

    let drX0 = false;
    let drX1 = true;  // Start closed
    let drX2 = false;
    let drY0 = false;
    let drY1 = false;
    let drT0Ms = 0;
    let drT0Done = false;
    let drInterval = null;

    const drOpenOut = document.getElementById("dr-open-out");
    const drCloseOut = document.getElementById("dr-close-out");
    const drTimerVal = document.getElementById("dr-timer-val");
    const drMsg = document.getElementById("dr-message");

    function clearDrTimer() {
        if (drInterval) {
            window.clearInterval(drInterval);
            drInterval = null;
        }
    }

    function renderDr() {
        setState(drOpenOut, drY0);
        setState(drCloseOut, drY1);
        drTimerVal.textContent = `${(drT0Ms / 1000).toFixed(1)} s / 7.0 s`;

        document.getElementById("dr-x0-hl").classList.toggle("active", drX0);
        document.getElementById("dr-y0hold-hl").classList.toggle("active", drY0);
        document.getElementById("dr-x2nc-hl").classList.toggle("active", !drX2);
        document.getElementById("dr-y1nc-hl").classList.toggle("active", !drY1);
        document.getElementById("dr-y0-hl").classList.toggle("active", drY0);

        document.getElementById("dr-x2no-hl").classList.toggle("active", drX2);
        document.getElementById("dr-x0nc1-hl").classList.toggle("active", !drX0);
        document.getElementById("dr-t0-box").classList.toggle("active", drT0Done);
        document.getElementById("dr-t0-svg").textContent = `${(drT0Ms / 1000).toFixed(1)} s / 7.0 s`;

        document.getElementById("dr-t0no-hl").classList.toggle("active", drT0Done);
        document.getElementById("dr-y1hold-hl").classList.toggle("active", drY1);
        document.getElementById("dr-x0nc2-hl").classList.toggle("active", !drX0);
        document.getElementById("dr-x1nc-hl").classList.toggle("active", !drX1);
        document.getElementById("dr-y0nc-hl").classList.toggle("active", !drY0);
        document.getElementById("dr-y1-hl").classList.toggle("active", drY1);
    }

    function startDoorTimer() {
        clearDrTimer();
        drT0Ms = 0;
        drT0Done = false;
        drInterval = window.setInterval(() => {
            if (!drX2 || drX0) {
                clearDrTimer();
                return;
            }
            drT0Ms += 100;
            if (drT0Ms >= DR_HOLD_MS) {
                drT0Ms = DR_HOLD_MS;
                drT0Done = true;
                drX2 = false;
                drY1 = true;
                clearDrTimer();
                drMsg.textContent = "7.0 s complete! Closing Motor (Y1) is ON. Click 'CLOSE LIMIT (X1)' when closed.";
            }
            renderDr();
        }, 100);
    }

    document.getElementById("dr-sensor-btn").addEventListener("click", () => {
        clearDrTimer();
        drX0 = true;
        drX1 = false;
        drY1 = false;
        drT0Ms = 0;
        drT0Done = false;
        if (!drX2) {
            drY0 = true;
            drMsg.textContent = "Person detected (X0)! Opening Motor (Y0) is ON. Click 'OPEN LIMIT (X2)' when fully open.";
        } else {
            drMsg.textContent = "Person detected (X0) while open. Timer T0 held/reset.";
        }
        renderDr();
        window.setTimeout(() => {
            drX0 = false;
            if (drX2) {
                drMsg.textContent = "Person cleared. Door is OPEN (X2 ON). Timer T0 counting 7.0 s to close...";
                startDoorTimer();
            }
            renderDr();
        }, 350);
    });

    document.getElementById("dr-x2-btn").addEventListener("click", () => {
        if (!drY0 && !drX2) return;
        drX2 = true;
        drX1 = false;
        drY0 = false;
        drMsg.textContent = "Opening Limit Switch (X2) hit! Y0 stopped. Timer T0 counting 7.0 s before closing...";
        renderDr();
        if (!drX0) startDoorTimer();
    });

    document.getElementById("dr-x1-btn").addEventListener("click", () => {
        clearDrTimer();
        drX1 = true;
        drX2 = false;
        drY1 = false;
        drT0Ms = 0;
        drT0Done = false;
        drMsg.textContent = "Closing Limit Switch (X1) hit! Door is CLOSED and Y1 stopped.";
        renderDr();
    });

    document.getElementById("dr-reset-btn").addEventListener("click", () => {
        clearDrTimer();
        drX0 = false;
        drX1 = true;
        drX2 = false;
        drY0 = false;
        drY1 = false;
        drT0Ms = 0;
        drT0Done = false;
        drMsg.textContent = "Door reset to CLOSED (X1 ON). Click 'PERSON DETECTED (X0)' to open.";
        renderDr();
    });

    renderDr();
})();