import { join } from "path";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "fs";
export class StateManager {
    statePath;
    constructor(workDir) {
        this.statePath = join(workDir, "conductor", "setup_state.json");
    }
    ensureConductorDir() {
        const dir = join(this.statePath, "..");
        if (!existsSync(dir)) {
            mkdirSync(dir, { recursive: true });
        }
    }
    readState() {
        if (!existsSync(this.statePath)) {
            return { last_successful_step: "" };
        }
        try {
            return JSON.parse(readFileSync(this.statePath, "utf-8"));
        }
        catch (e) {
            return { last_successful_step: "" };
        }
    }
    writeState(step) {
        this.ensureConductorDir();
        const state = { last_successful_step: step };
        writeFileSync(this.statePath, JSON.stringify(state, null, 2));
    }
}
