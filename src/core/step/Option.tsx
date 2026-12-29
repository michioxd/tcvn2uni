import { Box, Button, Checkbox, CircularProgress, FormControl, FormControlLabel, FormGroup, FormHelperText, InputLabel, MenuItem, Select, SelectChangeEvent, Slider, Typography } from "@mui/material";
import React, { useEffect, useState } from "react";
import JSZip from 'jszip';
import { useSnackbar } from "notistack";
import ProcessingFile from "./ProcessingFile";


const charSupported: string[] = ['tcvn3', 'vni'];

export default function Option({ files, handleBack, setStep }: { files: File[], handleBack: () => void, setStep: (st: number) => void }) {
    const { enqueueSnackbar } = useSnackbar();
    const presentation = files.length === 1 && /\.pptx$/i.test(files[0].name) ? files[0] : undefined;

    const [slide, setSlide] = React.useState<number[]>([1, 1]);
    const [minMaxSlide, setMinMaxSlide] = useState<number[]>([1, 1]);
    const [loadingFile, setLoadingFile] = useState(!!presentation);
    const [startProcessingFile, setStartProcessingFile] = useState<boolean>(false);
    const [selectAllSlide, setSelectAllSlide] = useState<boolean>(true);
    const [selectedChar, setSelectedChar] = React.useState<number>(0);
    const [convertFont, setConvertFont] = useState(false);

    const handleChange = (event: SelectChangeEvent) => {
        const value = parseInt(event.target.value);
        setSelectedChar(value);
    };

    const handleChangeSelectAll = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSelectAllSlide(event.target.checked);
    };

    const handleChangeSlide = (
        event: Event,
        newValue: number | number[],
        activeThumb: number,
    ) => {
        if (!Array.isArray(newValue)) {
            return;
        }

        if (activeThumb === 0) {
            setSlide([Math.min(newValue[0], slide[1] - 1), slide[1]]);
        } else {
            setSlide([slide[0], Math.max(newValue[1], slide[0] + 1)]);
        }
    };

    useEffect(() => {
        if (!presentation) return;
        JSZip.loadAsync(presentation).then(zip => {
            const count = zip.file(/^ppt\/slides\/slide\d+\.xml$/).length;
            if (!count) throw new Error();
            setMinMaxSlide([1, count]);
            setSlide([1, count]);
            setLoadingFile(false);
        }).catch(() => {
            handleBack();
            enqueueSnackbar("Không thể đọc dữ liệu, vui lòng thử lại sau!", { variant: "error" });
        });
    }, [presentation]);

    if (startProcessingFile) return <ProcessingFile setStep={setStep} charset={charSupported[selectedChar]} slideRange={presentation && !selectAllSlide ? slide : undefined} files={files} handleBack={handleBack} convertFont={convertFont} />;

    if (loadingFile) return (
        <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CircularProgress size={'sm'} sx={{ mr: 2 }} />
            <Typography variant="body1">Đang đọc dữ liệu tệp, vui lòng chờ</Typography>
        </Box>
    );

    return (
        <>
            {files.length > 1 && <Typography sx={{ mb: 1 }}>{files.length} tệp sẽ dùng chung tùy chọn và được tải xuống dưới dạng ZIP. Tất cả slide sẽ được chuyển đổi.</Typography>}
            <FormControl fullWidth sx={{ mb: 1 }}>
                <InputLabel id="select-char-label">Chọn bảng mã của dữ liệu vào</InputLabel>
                <Select
                    labelId="select-char-label"
                    id="select-char"
                    value={String(selectedChar)}
                    label="Chọn bảng mã của dữ liệu vào"
                    onChange={handleChange}
                >
                    {charSupported.map((d, i) => (
                        <MenuItem value={i} key={i}>{d.toUpperCase()}</MenuItem>
                    ))}
                </Select>
                <FormHelperText>Nếu bảng mã hiện tại không khớp, vui lòng chuyển qua bảng mã khác!</FormHelperText>
            </FormControl>
            <FormGroup sx={{ mb: 2 }}>
                <FormControlLabel control={<Checkbox
                    value={convertFont}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                        setConvertFont(event.target.checked);
                    }} />}
                    label="Đổi phông TCVN3 hoặc VNI sang phông Unicode tương ứng, hoặc Arial nếu không có phông tương ứng" />
            </FormGroup>
            {presentation && (
                <>
                    <Typography variant="body1">
                        Vui lòng lựa chọn slide
                    </Typography>
                    <FormGroup>
                        <FormControlLabel control={<Checkbox inputProps={{ 'aria-label': 'controlled' }} defaultChecked onChange={handleChangeSelectAll} />} label="Chọn tất cả slide" />
                    </FormGroup>
                    <Box sx={{ width: '100%' }}>
                        <Slider
                            getAriaLabel={() => 'Chọn slide'}
                            valueLabelDisplay="auto"
                            value={slide}
                            min={minMaxSlide[0]}
                            max={minMaxSlide[1]}
                            onChange={handleChangeSlide}
                            disableSwap
                            disabled={selectAllSlide}
                        />
                    </Box>
                    <Typography variant="body2" color='GrayText'>
                        {selectAllSlide ? 'Đã chọn tất cả slide' : `Từ slide ${slide[0]} đến slide ${slide[1]}`}
                    </Typography>
                </>
            )}
            <br />
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button onClick={handleBack} sx={{ mr: 1 }}>Quay trở lại</Button>
                <Button variant="contained" onClick={() => { setStartProcessingFile(true); setStep(2) }}>Tiếp theo</Button>
            </Box>
        </>
    )
}