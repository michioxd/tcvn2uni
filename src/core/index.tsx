import { Box, Button, Step, StepLabel, Stepper, Typography } from "@mui/material";
import SelectFile from "./step/SelectFile";
import { useState } from "react";
import { useSnackbar } from "notistack";
import Option from "./step/Option";
import { convertLegacyOffice, legacyTarget } from "./legacyOffice";


export default function MainProgram() {
    const { enqueueSnackbar } = useSnackbar();
    const [currentStep, setCurrentStep] = useState<number>(0);
    const [waitingForSelectFile, setWaitingForSelectFile] = useState<boolean>(false);
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

    const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const input = e.currentTarget;
        const files = Array.from(input.files ?? []);
        if (!files.length) return;
        input.value = "";
        const formats = files.map(file => file.name.match(/\.([^.]+)$/)?.[1].toLowerCase());
        if (formats.some(extension => !legacyTarget(extension) && extension !== 'pptx' && extension !== 'docx' && extension !== 'xlsx')) {
            enqueueSnackbar('Chỉ hỗ trợ định dạng .doc, .docx, .xls, .xlsx, .ppt và .pptx!', { variant: 'error' });
            return;
        }
        setWaitingForSelectFile(true);
        try {
            const prepared: File[] = [];
            for (const [index, file] of files.entries()) {
                const target = legacyTarget(formats[index]);
                prepared.push(target ? await convertLegacyOffice(file, target) : file);
            }
            setSelectedFiles(prepared);
            setCurrentStep(1);
        } catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            enqueueSnackbar(`Không thể mở tệp Office cũ: ${detail}`, { variant: 'error', autoHideDuration: 8000 });
        } finally {
            setWaitingForSelectFile(false);
        }
    };

    return (
        <>
            <Stepper activeStep={currentStep}>
                <Step>
                    <StepLabel>Lựa chọn tệp</StepLabel>
                </Step>
                <Step>
                    <StepLabel>Cấu hình tuỳ chọn</StepLabel>
                </Step>
                <Step>
                    <StepLabel>Đang xử lý</StepLabel>
                </Step>
                <Step>
                    <StepLabel>Hoàn tất</StepLabel>
                </Step>
            </Stepper>
            <Box sx={{ display: 'flex', mt: 2, mb: 2, flexDirection: 'column' }}>
                {
                    selectedFiles.length ? <Option files={selectedFiles} setStep={setCurrentStep} handleBack={() => { setSelectedFiles([]); setCurrentStep(0) }} /> : <SelectFile isLoading={waitingForSelectFile} handle={handleSelectFile} />
                }
            </Box>
        </>
    )
}