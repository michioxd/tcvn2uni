import type { WorkerBrowserConverter } from "@matbee/libreoffice-converter/browser";

let engine: Promise<WorkerBrowserConverter> | undefined;

const legacyTargets = {
    doc: "docx",
    xls: "xlsx",
    ppt: "pptx",
} as const;

type LegacyTarget = typeof legacyTargets[keyof typeof legacyTargets];

export function legacyTarget(extension: string | undefined): LegacyTarget | undefined {
    if (extension === "doc" || extension === "xls" || extension === "ppt") return legacyTargets[extension];
}

export async function prepareOfficeIsolation(): Promise<boolean> {
    if (crossOriginIsolated || !navigator.serviceWorker || navigator.serviceWorker.controller) return false;
    const workers = navigator.serviceWorker;
    try {
        await workers.register(`${import.meta.env.BASE_URL}office-isolation.js`);
        await workers.ready;
        if (!workers.controller) {
            // Keep startup compatible with browsers without Promise.withResolvers.
            await new Promise<void>(resolve => workers.addEventListener("controllerchange", () => resolve(), { once: true }));
        }
        window.location.reload();
        return true;
    } catch (error) {
        console.warn("Office WebAssembly isolation is unavailable", error);
        return false;
    }
}

async function startOfficeEngine(): Promise<WorkerBrowserConverter> {
    // This optional, isolation-dependent runtime is only loaded for legacy uploads.
    const { WorkerBrowserConverter, createWasmPaths } = await import("@matbee/libreoffice-converter/browser");
    const base = new URL(`${import.meta.env.BASE_URL}office-engine/`, window.location.origin);
    const converter = new WorkerBrowserConverter({
        ...createWasmPaths(new URL("wasm/", base).href),
        browserWorkerJs: new URL("dist/browser.worker.global.js", base).href,
    });
    await converter.initialize();
    return converter;
}

export async function convertLegacyOffice(file: File, outputFormat: LegacyTarget): Promise<File> {
    if (!crossOriginIsolated) throw new Error("Trình duyệt không hỗ trợ môi trường xử lý tệp Office cũ.");
    engine ??= startOfficeEngine().catch(error => {
        engine = undefined;
        throw error;
    });
    const converter = await engine;
    const { data, mimeType } = await converter.convert(await file.arrayBuffer(), { outputFormat }, file.name);
    const bytes = data.buffer instanceof ArrayBuffer
        ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : new Uint8Array(data);
    return new File([bytes], file.name.replace(/\.[^.]+$/, `.${outputFormat}`), { type: mimeType });
}
