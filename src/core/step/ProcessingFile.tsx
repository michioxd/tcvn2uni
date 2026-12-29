import { Box, Button, LinearProgress, Typography } from "@mui/material";
import JSZip from "jszip";
import { useSnackbar } from "notistack";
import { useEffect, useRef, useState } from "react";
import { saveAs } from "file-saver";
import { VietnameseConversion } from "vietnamese-conversion";
import { replaceOfficeFonts } from "./fontMapping";
import { uppercaseSlideRuns, uppercaseWordRuns, uppercaseWorkbookStrings } from "./uppercaseFonts";

async function convertDocument(file: File, charset: string, convertFont: boolean, slideRange?: number[]) {
    const zip = await JSZip.loadAsync(file);
    const extension = file.name.split('.').pop()?.toLowerCase();
    const preserveUppercase = convertFont && charset === "tcvn3";
    const decode = (xml: string) => new VietnameseConversion(xml, charset).toCharset("unicode");
    const mapFonts = (xml: string) => convertFont ? replaceOfficeFonts(xml, charset === "vni") : xml;

    if (extension === "pptx") {
        const slides = zip.file(/^ppt\/slides\/slide\d+\.xml$/)
            .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
        if (!slides.length) throw new Error("Không tìm thấy slide.");
        const selected = slideRange ? slides.slice(slideRange[0] - 1, slideRange[1]) : slides;
        for (const slide of selected) {
            const xml = decode(await slide.async("string"));
            zip.file(slide.name, mapFonts(preserveUppercase ? uppercaseSlideRuns(xml) : xml));
        }
    } else if (extension === "xlsx") {
        if (!zip.file("xl/workbook.xml")) throw new Error("Không tìm thấy sổ làm việc.");
        const sharedPath = "xl/sharedStrings.xml";
        const stylesPath = "xl/styles.xml";
        const strings = await zip.file(sharedPath)?.async("string");
        const styles = convertFont ? await zip.file(stylesPath)?.async("string") : undefined;
        const converted = await uppercaseWorkbookStrings(zip, strings === undefined ? undefined : decode(strings),
            preserveUppercase ? styles : undefined, decode, mapFonts, preserveUppercase);
        if (converted !== undefined) zip.file(sharedPath, mapFonts(converted));
        if (styles !== undefined) zip.file(stylesPath, mapFonts(styles));
    } else {
        const documentPath = "word/document.xml";
        const stylesPath = "word/styles.xml";
        const document = zip.file(documentPath);
        if (!document) throw new Error("Không tìm thấy nội dung Word.");
        const xml = decode(await document.async("string"));
        const styles = convertFont ? await zip.file(stylesPath)?.async("string") : undefined;
        zip.file(documentPath, mapFonts(preserveUppercase ? uppercaseWordRuns(xml, styles) : xml));
        if (styles !== undefined) zip.file(stylesPath, mapFonts(styles));
    }
    return zip.generateAsync({ type: "blob" });
}

type ProcessingProps = {
    files: File[];
    charset: string;
    convertFont: boolean;
    slideRange?: number[];
    setStep: (step: number) => void;
    handleBack: () => void;
};

export default function ProcessingFile({ files, charset, convertFont, slideRange, setStep, handleBack }: ProcessingProps) {
    const { enqueueSnackbar } = useSnackbar();
    const started = useRef(false);
    const [progress, setProgress] = useState(0);
    const [completed, setCompleted] = useState(false);

    useEffect(() => {
        if (started.current) return;
        started.current = true;
        async function processFiles() {
            const archive = files.length > 1 ? new JSZip() : undefined;
            let currentFile = "";
            try {
                for (const [index, file] of files.entries()) {
                    currentFile = file.name;
                    const data = await convertDocument(file, charset, convertFont, slideRange);
                    const filename = `converted-${file.name.replace(/[\\/]/g, "_")}`;
                    if (archive) {
                        const dot = filename.lastIndexOf(".");
                        let entry = filename;
                        for (let suffix = 2; archive.file(entry); suffix++) {
                            entry = `${filename.slice(0, dot)} (${suffix})${filename.slice(dot)}`;
                        }
                        archive.file(entry, data);
                    } else {
                        saveAs(data, filename);
                    }
                    setProgress((index + 1) / (files.length + (archive ? 1 : 0)) * 100);
                }
                if (archive) {
                    currentFile = "converted.zip";
                    saveAs(await archive.generateAsync({ type: "blob", compression: "STORE" }), currentFile);
                }
                setProgress(100);
                setStep(3);
                setCompleted(true);
            } catch (error) {
                const detail = error instanceof Error ? error.message : String(error);
                enqueueSnackbar(`${currentFile}: ${detail}`, { variant: "error" });
                handleBack();
            }
        }
        void processFiles();
    }, [files, charset, convertFont, slideRange, setStep, handleBack, enqueueSnackbar]);

    return (
        <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            {completed ? <>
                <Typography variant="body1">Hoàn tất quá trình chuyển đổi!</Typography>
                <Button variant="contained" onClick={handleBack} sx={{ mt: 2 }}>Chuyển đổi file khác</Button>
            </> : <>
                <Typography variant="body1">Đang xử lý, vui lòng chờ</Typography>
                <LinearProgress sx={{ mt: 2, width: '100%' }} variant="determinate" value={progress} />
            </>}
        </Box>
    );
}
