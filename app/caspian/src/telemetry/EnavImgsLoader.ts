export class EnavImgsLoader {
    fetchOptions: RequestInit = {};
    outputFrames = false;
    eventDuration = 5.0;
    minimumDuration = 0.0;

    constructor() {
    }

    load(url: string) {
        const frames: Array<{time: number, state: {annotations: Array<Record<string, unknown>>}}> = [];
        const match =
            /(disp_approx|VgncRawLeft|VgncRawRight)_([0-9]*)-([0-9]*)/.exec(url);
        if (!match) throw new Error(`Invalid URL format: ${url}`);
        const sclkStr = `${match[2]}.${match[3]}`;
        const sclk = parseFloat(sclkStr);

        frames.push({
            time: sclk,
            state: {
                annotations: [{
                    permalink: url,
                    ocs_name: url
                }],
            },
        });

        return frames;
    }
}
