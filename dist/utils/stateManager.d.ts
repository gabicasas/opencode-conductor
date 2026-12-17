export interface SetupState {
    last_successful_step: string;
}
export declare class StateManager {
    private statePath;
    constructor(workDir: string);
    ensureConductorDir(): void;
    readState(): SetupState;
    writeState(step: string): void;
}
