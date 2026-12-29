import { uppercaseBaseFamily } from "./uppercaseFonts";

const fontMap: Record<string, string> = {
    ".VnTime": "Times New Roman",
    ".VnArial": "Arial",
    ".VnCourier New": "Courier New",
    ".VnCentury Schoolbook": "UTM Centur",
    ".VnHelvetIns": "UTM HelvetIns",
};

const vniFontMap: Record<string, string> = {
    "vni-times": "Times New Roman",
    "vni-win sample font": "Times New Roman",
    "vni-avo": "UTM Avo",
    "vni-aptima": "UTM Aptima",
    "vni-centur": "UTM Centur",
    "vni-cooper": "UTM Cooper Black",
    "vni-cooper-heavy": "UTM Cooper Black",
    "vni-helve": "UTM Helve",
    "vni-swiss-condense": "UTM Swiss Condensed",
};

function isBahamasBold(name: string): boolean {
    return /^\.VnBahamasBH?(?: Bold)?$/.test(name);
}

function preserveEncodedBold(xml: string): string {
    if (!xml.includes(".VnBahamasB")) return xml;
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    let changed = false;
    for (const node of Array.from(doc.getElementsByTagName("*"))) {
        const parent = node.parentElement;
        if (!parent) continue;
        const { localName, namespaceURI, prefix } = node;
        const wordFont = localName === "rFonts" && parent.localName === "rPr";
        const slideFont = localName === "latin" && /^(rPr|defRPr|endParaRPr)$/.test(parent.localName);
        const excelFont = (localName === "name" && parent.localName === "font")
            || (localName === "rFont" && parent.localName === "rPr");
        if (!wordFont && !slideFont && !excelFont) continue;
        const bold = Array.from(node.attributes).some(({ localName: key, value }) =>
            (wordFont ? /^(ascii|hAnsi|eastAsia|cs)$/.test(key) : key === (slideFont ? "typeface" : "val"))
            && isBahamasBold(value));
        if (!bold) continue;
        if (slideFont) {
            parent.setAttribute("b", "1");
        } else {
            let property = Array.from(parent.children).find(child => child.localName === "b");
            if (!property) {
                property = doc.createElementNS(namespaceURI, prefix ? `${prefix}:b` : "b");
                // Word's rFonts precedes b; Excel rich-text rFont also precedes b.
                node.after(property);
            }
            if (wordFont) property.setAttributeNS(namespaceURI, prefix ? `${prefix}:val` : "val", "1");
            else property.setAttribute("val", "1");
        }
        changed = true;
    }
    return changed ? new XMLSerializer().serializeToString(doc) : xml;
}

export function replaceOfficeFonts(xml: string, vni = false): string {
    return (vni ? xml : preserveEncodedBold(xml)).replace(/<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>|<(?:[\w.-]+:)?([\w.-]+)\b(?:[^<>"']|"[^"]*"|'[^']*')*>/g, (tag, element) => {
        if (!element) return tag;
        return tag.replace(/(\s+(?:[\w.-]+:)?([\w.-]+)\s*=\s*)("([^"]*)"|'([^']*)')/g,
            (attribute, prefix, key, quoted, doubleQuoted, singleQuoted) => {
                const isFont = element === "rFonts" ? /^(ascii|hAnsi|eastAsia|cs)$/.test(key)
                    : element === "name" || element === "rFont" ? key === "val" : key === "typeface";
                const name = doubleQuoted ?? singleQuoted;
                if (!isFont) return attribute;
                let replacement: string;
                if (vni) {
                    const family = name.trim().toLowerCase();
                    if (!family.startsWith("vni-")) return attribute;
                    replacement = vniFontMap[family] ?? vniFontMap[family.replace(/[- ](?:bold(?:[- ]italic)?|italic|regular|normal)$/, "")] ?? "Arial";
                } else {
                    if (!name.startsWith(".Vn")) return attribute;
                    replacement = fontMap[uppercaseBaseFamily(name) ?? name] ?? "Arial";
                }
                return `${prefix}${quoted[0]}${replacement}${quoted[0]}`;
            });
    });
}
