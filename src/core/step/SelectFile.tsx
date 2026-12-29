import { Typography } from "@mui/material";
import React from "react";
import Style from './SelectFile.module.scss';

export default function SelectFile({ isLoading, handle }: { isLoading?: boolean, handle?: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
    return (
        <>
            <div className={Style.SelectFileArea} aria-busy={isLoading}>
                <input className={Style.SelectFileInput} onChange={handle} type="file" multiple accept=".doc,.docx,.xls,.xlsx,.ppt,.pptx" disabled={isLoading} />
                <div className={Style.TopArea}>
                    <Typography variant="body2">
                        {isLoading ? 'Đang chuẩn bị tệp Office, vui lòng chờ…' : 'Nhấn vào đây để chọn tệp hoặc kéo thả tệp vào vùng có màu xám này'}
                    </Typography>
                    <br />
                    <Typography textAlign={'center'} variant="body2" color="GrayText" fontSize={13}>
                        Chấp nhận tệp <b>.doc, .docx, .xls, .xlsx, .ppt, .pptx</b>. Chọn nhiều tệp để tải một tệp ZIP.
                        <br />
                        Tệp càng lớn xử lý càng lâu hơn!
                    </Typography>
                </div>
            </div>
        </>
    )
}