import type JSZip from "jszip";

const parse = (xml: string) => new DOMParser().parseFromString(xml, "application/xml");
const serialize = (doc: Document) => new XMLSerializer().serializeToString(doc);
const elements = (root: Document | Element, name: string) => root.getElementsByTagNameNS("*", name);
const child = (root: Element | undefined, name: string) => root && Array.from(root.children).find(node => node.localName === name);
const attr = (node: Element | undefined, name: string) => node && Array.from(node.attributes).find(a => a.localName === name)?.value;

export function uppercaseBaseFamily(name: string | undefined): string | undefined {
    // Some producers store the full face name instead of the family name.
    return name?.match(/^(\.Vn.+)H(?: (?:Regular|Normal|Medium|Bold|Italic|Bold Italic))?$/)?.[1];
}

function capitalize(node: Element | undefined): boolean {
    const text = node?.textContent;
    if (!node || !text) return false;
    const upper = text.toUpperCase();
    if (upper === text) return false;
    node.textContent = upper;
    return true;
}

export function uppercaseWordRuns(xml: string, stylesXml?: string): string {
    const doc = parse(xml);
    const font = (properties: Element | undefined) => {
        const fonts = child(properties, "rFonts");
        return attr(fonts, "hAnsi") ?? attr(fonts, "ascii");
    };
    const styles = new Map<string, Element>();
    let defaultParagraph: string | undefined;
    let defaultFont: string | undefined;
    if (stylesXml) {
        const root = parse(stylesXml).documentElement;
        for (const style of Array.from(elements(root, "style"))) {
            const id = attr(style, "styleId");
            if (!id) continue;
            styles.set(id, style);
            if (attr(style, "type") === "paragraph" && /^(1|true|on)$/.test(attr(style, "default") ?? "")) defaultParagraph = id;
        }
        defaultFont = font(child(child(child(root, "docDefaults"), "rPrDefault"), "rPr"));
    }
    const styleFont = (id: string | undefined) => {
        const seen = new Set<string>();
        while (id && !seen.has(id)) {
            seen.add(id);
            const style = styles.get(id);
            const name = font(child(style, "rPr"));
            if (name !== undefined) return name;
            id = attr(child(style, "basedOn"), "val");
        }
    };
    let changed = false;
    for (const run of Array.from(elements(doc, "r"))) {
        const props = child(run, "rPr");
        let paragraph = run.parentElement;
        while (paragraph && paragraph.localName !== "p") paragraph = paragraph.parentElement;
        const paragraphStyle = attr(child(child(paragraph ?? undefined, "pPr"), "pStyle"), "val");
        const name = font(props) ?? styleFont(attr(child(props, "rStyle"), "val"))
            ?? styleFont(paragraphStyle ?? defaultParagraph) ?? defaultFont;
        if (!uppercaseBaseFamily(name)) continue;
        for (const text of Array.from(run.children)) {
            if (text.localName === "t") changed = capitalize(text) || changed;
        }
    }
    return changed ? serialize(doc) : xml;
}

export function uppercaseSlideRuns(xml: string): string {
    const doc = parse(xml);
    const font = (properties: Element | undefined) => attr(child(properties, "latin"), "typeface");
    let changed = false;
    for (const paragraph of Array.from(elements(doc, "p"))) {
        const props = child(paragraph, "pPr");
        const level = Number(attr(props, "lvl") ?? 0) + 1;
        const listStyle = child(paragraph.parentElement ?? undefined, "lstStyle");
        const defaultFont = font(child(props, "defRPr"))
            ?? font(child(child(listStyle, `lvl${level}pPr`), "defRPr"))
            ?? font(child(child(listStyle, "defPPr"), "defRPr"));
        for (const run of Array.from(paragraph.children)) {
            if (run.localName !== "r" && run.localName !== "fld") continue;
            if (uppercaseBaseFamily(font(child(run, "rPr")) ?? defaultFont)) {
                changed = capitalize(child(run, "t")) || changed;
            }
        }
    }
    return changed ? serialize(doc) : xml;
}

function uppercaseExcelString(item: Element, upper: boolean): boolean {
    let changed = upper && capitalize(child(item, "t"));
    for (const run of Array.from(item.children)) {
        if (run.localName !== "r") continue;
        const font = attr(child(child(run, "rPr"), "rFont"), "val");
        if (font === undefined ? upper : uppercaseBaseFamily(font) !== undefined) {
            changed = capitalize(child(run, "t")) || changed;
        }
    }
    return changed;
}

export async function uppercaseWorkbookStrings(
    zip: JSZip, sharedXml: string | undefined, stylesXml: string | undefined,
    decode: (xml: string) => string, replaceFonts: (xml: string) => string, preserveUppercase = true,
): Promise<string | undefined> {
    const shared = sharedXml === undefined ? undefined : parse(sharedXml);
    const items = shared ? Array.from(elements(shared, "si")) : [];
    const styles = stylesXml === undefined ? undefined : parse(stylesXml).documentElement;
    const fonts = Array.from(child(styles, "fonts")?.children ?? []);
    const xfs = Array.from(child(styles, "cellXfs")?.children ?? []);
    const baseXfs = Array.from(child(styles, "cellStyleXfs")?.children ?? []);
    const upperStyles = xfs.map(xf => {
        const base = baseXfs[Number(attr(xf, "xfId") ?? 0)];
        const fontId = attr(xf, "applyFont") === "0" ? attr(base, "fontId") : attr(xf, "fontId") ?? attr(base, "fontId");
        return uppercaseBaseFamily(attr(child(fonts[Number(fontId ?? 0)], "name"), "val")) !== undefined;
    });
    let nextIndex = items.length;
    let sharedChanged = false;
    if (preserveUppercase) {
        for (const item of items) sharedChanged = uppercaseExcelString(item, false) || sharedChanged;
    }
    const upperIndexes = new Map<number, number>();
    for (const file of zip.file(/^xl\/worksheets\/[^/]+\.xml$/)) {
        const xml = await file.async("string");
        const worksheet = parse(xml);
        let changed = false;
        for (const cell of Array.from(elements(worksheet, "c"))) {
            const row = cell.parentElement ?? undefined;
            const style = attr(cell, "s") ?? (attr(row, "customFormat") === "1" ? attr(row, "s") : undefined);
            const upper = upperStyles[Number(style ?? 0)] ?? false;
            if (attr(cell, "t") === "inlineStr") {
                const item = child(cell, "is");
                if (!item) continue;
                for (const text of Array.from(elements(item, "t"))) {
                    const original = text.textContent ?? "";
                    const converted = decode(original);
                    if (original !== converted) {
                        text.textContent = converted;
                        changed = true;
                    }
                }
                if (preserveUppercase) changed = uppercaseExcelString(item, upper) || changed;
            } else if (upper && shared && attr(cell, "t") === "s") {
                const value = child(cell, "v");
                const index = Number(value?.textContent);
                if (!value || !items[index]) continue;
                let upperIndex = upperIndexes.get(index);
                if (upperIndex === undefined) {
                    // A shared string can also be referenced by cells using a normal font.
                    const copy = items[index].cloneNode(true) as Element;
                    upperIndex = index;
                    if (uppercaseExcelString(copy, true)) {
                        upperIndex = nextIndex++;
                        shared.documentElement.appendChild(copy);
                        sharedChanged = true;
                    }
                    upperIndexes.set(index, upperIndex);
                }
                if (upperIndex !== index) {
                    value.textContent = String(upperIndex);
                    changed = true;
                }
            }
        }
        const updated = replaceFonts(changed ? serialize(worksheet) : xml);
        if (updated !== xml) zip.file(file.name, updated);
    }
    if (shared && nextIndex !== items.length && shared.documentElement.hasAttribute("uniqueCount")) {
        shared.documentElement.setAttribute("uniqueCount", String(nextIndex));
    }
    return shared && sharedChanged ? serialize(shared) : sharedXml;
}
