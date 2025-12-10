export const getCloudinaryViewerUrl = (url: string, messageType?: string): string => {
    if (!url || !url.includes('res.cloudinary.com')) return url;

    const fileName = decodeURIComponent(url.split('/').pop()?.split('?')[0] || '');
    const lowerName = fileName.toLowerCase();

    const isImage = /\.(jpe?g|png|gif|webp|bmp)$/i.test(fileName);
    const isVideo = /\.(mp4|mov|avi|webm|mkv)$/i.test(fileName);

    // Tìm vị trí của "/upload/"
    const splitIndex = url.indexOf('/upload/') + 8; // +8 để lấy vị trí sau chữ upload/
    const baseUrl = url.substring(0, splitIndex);
    const restUrl = url.substring(splitIndex);

    if (url.includes('/raw/upload/')) {
        return url;
    }
    // 2. VIDEO -> Tối ưu phát
    if (isVideo) {
        return `${baseUrl}vc_auto,q_auto/${restUrl}`;
    }

    // 3. ẢNH -> Tối ưu hiển thị
    if (isImage) {
        return `${baseUrl}q_auto,f_auto/${restUrl}`;
    }

    return url;
};