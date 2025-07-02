export class LockMechanism {
    private isLocked: boolean = false;
    private pendingCallbacks: Array<{ generator: (() => Promise<void>), resolve: () => void }> = [];

    public async executeLock(cb: () => Promise<void>): Promise<void> {
        if (this.isLocked) {
            return new Promise<void>((resolve) => {
                this.pendingCallbacks.push({
                    generator: cb,
                    resolve,
                });
            });
        }
        else {
            this.isLocked = true;
            await cb();
            while (this.pendingCallbacks.length > 0) {
                const pendingCallbacks = [...this.pendingCallbacks];
                this.pendingCallbacks.length = 0;
                for (const { generator, resolve } of pendingCallbacks) {
                    await generator();
                    resolve();
                }
            }
            this.isLocked = false;
        }
    }
}