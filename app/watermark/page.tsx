"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

type WatermarkPosition =
    | "top-left"
    | "top-center"
    | "top-right"
    | "center-left"
    | "center"
    | "center-right"
    | "bottom-left"
    | "bottom-center"
    | "bottom-right";

interface ImageFile {
    id: string;
    file: File;
    preview: string;
    processedUrl?: string;
}

export default function WatermarkTool() {
    const [images, setImages] = useState<ImageFile[]>([]);
    const [position, setPosition] = useState<WatermarkPosition>("bottom-right");
    const [opacity, setOpacity] = useState(70);
    const [scale, setScale] = useState(20);
    const [padding, setPadding] = useState(20);
    const [isProcessing, setIsProcessing] = useState(false);
    const [watermarkLoaded, setWatermarkLoaded] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const watermarkImageRef = useRef<HTMLImageElement | null>(null);

    // Load watermark image on mount
    useEffect(() => {
        const img = document.createElement("img");
        img.crossOrigin = "anonymous";
        img.onload = () => {
            watermarkImageRef.current = img;
            setWatermarkLoaded(true);
        };
        img.src = "/senlyzer-watermark.svg";
    }, []);

    const handleFileSelect = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const files = Array.from(e.target.files || []);
            const newImages: ImageFile[] = files
                .filter((file) => file.type.startsWith("image/"))
                .map((file) => ({
                    id: Math.random().toString(36).substring(7),
                    file,
                    preview: URL.createObjectURL(file),
                }));
            setImages((prev) => [...prev, ...newImages]);
        },
        []
    );

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        const files = Array.from(e.dataTransfer.files);
        const newImages: ImageFile[] = files
            .filter((file) => file.type.startsWith("image/"))
            .map((file) => ({
                id: Math.random().toString(36).substring(7),
                file,
                preview: URL.createObjectURL(file),
            }));
        setImages((prev) => [...prev, ...newImages]);
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
    }, []);

    const removeImage = useCallback((id: string) => {
        setImages((prev) => {
            const img = prev.find((i) => i.id === id);
            if (img) {
                URL.revokeObjectURL(img.preview);
                if (img.processedUrl) URL.revokeObjectURL(img.processedUrl);
            }
            return prev.filter((i) => i.id !== id);
        });
    }, []);

    const getWatermarkPosition = (
        canvasWidth: number,
        canvasHeight: number,
        wmWidth: number,
        wmHeight: number
    ) => {
        const pad = padding;
        const positions: Record<WatermarkPosition, { x: number; y: number }> = {
            "top-left": { x: pad, y: pad },
            "top-center": { x: (canvasWidth - wmWidth) / 2, y: pad },
            "top-right": { x: canvasWidth - wmWidth - pad, y: pad },
            "center-left": { x: pad, y: (canvasHeight - wmHeight) / 2 },
            center: {
                x: (canvasWidth - wmWidth) / 2,
                y: (canvasHeight - wmHeight) / 2,
            },
            "center-right": {
                x: canvasWidth - wmWidth - pad,
                y: (canvasHeight - wmHeight) / 2,
            },
            "bottom-left": { x: pad, y: canvasHeight - wmHeight - pad },
            "bottom-center": {
                x: (canvasWidth - wmWidth) / 2,
                y: canvasHeight - wmHeight - pad,
            },
            "bottom-right": {
                x: canvasWidth - wmWidth - pad,
                y: canvasHeight - wmHeight - pad,
            },
        };
        return positions[position];
    };

    const processImage = async (imageFile: ImageFile): Promise<string> => {
        return new Promise((resolve, reject) => {
            const img = document.createElement("img");
            img.onload = () => {
                const canvas = document.createElement("canvas");
                const ctx = canvas.getContext("2d");
                if (!ctx || !watermarkImageRef.current) {
                    reject(new Error("Canvas context not available"));
                    return;
                }

                canvas.width = img.width;
                canvas.height = img.height;

                // Draw original image
                ctx.drawImage(img, 0, 0);

                // Calculate watermark size
                const wmWidth = (img.width * scale) / 100;
                const wmHeight =
                    (wmWidth / watermarkImageRef.current.width) *
                    watermarkImageRef.current.height;

                // Get position
                const pos = getWatermarkPosition(
                    canvas.width,
                    canvas.height,
                    wmWidth,
                    wmHeight
                );

                // Draw watermark with opacity
                ctx.globalAlpha = opacity / 100;
                ctx.drawImage(watermarkImageRef.current, pos.x, pos.y, wmWidth, wmHeight);
                ctx.globalAlpha = 1;

                // Convert to blob URL
                canvas.toBlob(
                    (blob) => {
                        if (blob) {
                            resolve(URL.createObjectURL(blob));
                        } else {
                            reject(new Error("Failed to create blob"));
                        }
                    },
                    "image/png",
                    0.95
                );
            };
            img.onerror = () => reject(new Error("Failed to load image"));
            img.src = imageFile.preview;
        });
    };

    const processAllImages = async () => {
        if (!watermarkLoaded || images.length === 0) return;

        setIsProcessing(true);
        try {
            const processedImages = await Promise.all(
                images.map(async (img) => {
                    const processedUrl = await processImage(img);
                    return { ...img, processedUrl };
                })
            );
            setImages(processedImages);
        } catch (error) {
            console.error("Error processing images:", error);
        }
        setIsProcessing(false);
    };

    const downloadImage = (imageFile: ImageFile) => {
        const url = imageFile.processedUrl || imageFile.preview;
        const a = document.createElement("a");
        a.href = url;
        a.download = `watermarked_${imageFile.file.name}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const downloadAllImages = () => {
        images.forEach((img) => {
            if (img.processedUrl) {
                downloadImage(img);
            }
        });
    };

    const clearAll = () => {
        images.forEach((img) => {
            URL.revokeObjectURL(img.preview);
            if (img.processedUrl) URL.revokeObjectURL(img.processedUrl);
        });
        setImages([]);
    };

    const positionLabels: Record<WatermarkPosition, string> = {
        "top-left": "Trên - Trái",
        "top-center": "Trên - Giữa",
        "top-right": "Trên - Phải",
        "center-left": "Giữa - Trái",
        center: "Chính giữa",
        "center-right": "Giữa - Phải",
        "bottom-left": "Dưới - Trái",
        "bottom-center": "Dưới - Giữa",
        "bottom-right": "Dưới - Phải",
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            {/* Navigation */}
            <nav className="fixed top-0 left-0 right-0 z-50 glass">
                <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2">
                        <Image
                            src="/senlyzer-logo.svg"
                            alt="Senlyzer Logo"
                            width={150}
                            height={40}
                            className="h-10 w-auto"
                        />
                    </Link>
                    <Link
                        href="/"
                        className="px-6 py-2.5 rounded-full glass text-foreground font-medium hover:bg-white/10 transition-colors"
                    >
                        Trang chủ
                    </Link>
                </div>
            </nav>

            <main className="pt-28 pb-16 px-6">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="text-center mb-12">
                        <h1 className="text-4xl md:text-5xl font-bold mb-4">
                            <span className="bg-gradient-to-r from-primary-light via-secondary to-accent bg-clip-text text-transparent">
                                Thêm Watermark
                            </span>
                        </h1>
                        <p className="text-foreground/60 text-lg max-w-2xl mx-auto">
                            Upload ảnh, tùy chỉnh watermark và tải về ngay lập tức. Mọi thứ
                            được xử lý trực tiếp trên trình duyệt của bạn.
                        </p>
                    </div>

                    <div className="grid lg:grid-cols-3 gap-8">
                        {/* Left Panel - Settings */}
                        <div className="lg:col-span-1 space-y-6">
                            {/* Watermark Preview */}
                            <div className="p-6 rounded-2xl glass">
                                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                    <svg
                                        className="w-5 h-5 text-primary"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                        />
                                    </svg>
                                    Logo Watermark
                                </h3>
                                <div className="bg-white/5 rounded-xl p-4 flex items-center justify-center">
                                    <Image
                                        src="/senlyzer-watermark.svg"
                                        alt="Senlyzer Watermark"
                                        width={150}
                                        height={40}
                                        className="opacity-80"
                                    />
                                </div>
                            </div>

                            {/* Position */}
                            <div className="p-6 rounded-2xl glass">
                                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                    <svg
                                        className="w-5 h-5 text-primary"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"
                                        />
                                    </svg>
                                    Vị trí
                                </h3>
                                <div className="grid grid-cols-3 gap-2">
                                    {(Object.keys(positionLabels) as WatermarkPosition[]).map(
                                        (pos) => (
                                            <button
                                                key={pos}
                                                onClick={() => setPosition(pos)}
                                                className={`p-3 rounded-lg text-xs font-medium transition-all ${position === pos
                                                        ? "bg-gradient-to-r from-primary to-secondary text-white"
                                                        : "bg-white/5 hover:bg-white/10 text-foreground/70"
                                                    }`}
                                            >
                                                {positionLabels[pos]}
                                            </button>
                                        )
                                    )}
                                </div>
                            </div>

                            {/* Controls */}
                            <div className="p-6 rounded-2xl glass space-y-6">
                                <h3 className="text-lg font-semibold flex items-center gap-2">
                                    <svg
                                        className="w-5 h-5 text-primary"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                                        />
                                    </svg>
                                    Tùy chỉnh
                                </h3>

                                {/* Opacity */}
                                <div>
                                    <label className="block text-sm text-foreground/70 mb-2">
                                        Độ trong suốt: {opacity}%
                                    </label>
                                    <input
                                        type="range"
                                        min="10"
                                        max="100"
                                        value={opacity}
                                        onChange={(e) => setOpacity(Number(e.target.value))}
                                        className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                                    />
                                </div>

                                {/* Scale */}
                                <div>
                                    <label className="block text-sm text-foreground/70 mb-2">
                                        Kích thước: {scale}%
                                    </label>
                                    <input
                                        type="range"
                                        min="5"
                                        max="50"
                                        value={scale}
                                        onChange={(e) => setScale(Number(e.target.value))}
                                        className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                                    />
                                </div>

                                {/* Padding */}
                                <div>
                                    <label className="block text-sm text-foreground/70 mb-2">
                                        Khoảng cách: {padding}px
                                    </label>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={padding}
                                        onChange={(e) => setPadding(Number(e.target.value))}
                                        className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                                    />
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="space-y-3">
                                <button
                                    onClick={processAllImages}
                                    disabled={images.length === 0 || isProcessing || !watermarkLoaded}
                                    className="w-full py-4 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-primary/30 transition-all"
                                >
                                    {isProcessing ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <svg
                                                className="w-5 h-5 animate-spin"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                            >
                                                <circle
                                                    className="opacity-25"
                                                    cx="12"
                                                    cy="12"
                                                    r="10"
                                                    stroke="currentColor"
                                                    strokeWidth="4"
                                                />
                                                <path
                                                    className="opacity-75"
                                                    fill="currentColor"
                                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                                />
                                            </svg>
                                            Đang xử lý...
                                        </span>
                                    ) : (
                                        `Thêm Watermark (${images.length} ảnh)`
                                    )}
                                </button>

                                {images.some((img) => img.processedUrl) && (
                                    <button
                                        onClick={downloadAllImages}
                                        className="w-full py-4 rounded-xl glass text-foreground font-semibold hover:bg-white/10 transition-colors flex items-center justify-center gap-2"
                                    >
                                        <svg
                                            className="w-5 h-5"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                                            />
                                        </svg>
                                        Tải về tất cả
                                    </button>
                                )}

                                {images.length > 0 && (
                                    <button
                                        onClick={clearAll}
                                        className="w-full py-3 rounded-xl text-red-400 font-medium hover:bg-red-500/10 transition-colors"
                                    >
                                        Xóa tất cả
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Right Panel - Images */}
                        <div className="lg:col-span-2">
                            {/* Upload Area */}
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                onDrop={handleDrop}
                                onDragOver={handleDragOver}
                                className="border-2 border-dashed border-white/20 rounded-2xl p-12 text-center cursor-pointer hover:border-primary/50 hover:bg-white/5 transition-all mb-8"
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handleFileSelect}
                                    className="hidden"
                                />
                                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mx-auto mb-4">
                                    <svg
                                        className="w-8 h-8 text-primary"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                                        />
                                    </svg>
                                </div>
                                <p className="text-lg font-medium mb-2">
                                    Kéo thả ảnh vào đây hoặc click để chọn
                                </p>
                                <p className="text-foreground/50 text-sm">
                                    Hỗ trợ: PNG, JPG, WEBP, GIF
                                </p>
                            </div>

                            {/* Image Grid */}
                            {images.length > 0 && (
                                <div className="grid sm:grid-cols-2 gap-4">
                                    {images.map((img) => (
                                        <div
                                            key={img.id}
                                            className="relative group rounded-2xl overflow-hidden glass"
                                        >
                                            <div className="aspect-video relative">
                                                <Image
                                                    src={img.processedUrl || img.preview}
                                                    alt="Uploaded image"
                                                    fill
                                                    className="object-cover"
                                                />
                                                {img.processedUrl && (
                                                    <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-green-500/90 text-white text-xs font-medium">
                                                        ✓ Đã thêm watermark
                                                    </div>
                                                )}
                                            </div>
                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                                                {img.processedUrl && (
                                                    <button
                                                        onClick={() => downloadImage(img)}
                                                        className="p-3 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                                                        title="Tải về"
                                                    >
                                                        <svg
                                                            className="w-5 h-5"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                                                            />
                                                        </svg>
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => removeImage(img.id)}
                                                    className="p-3 rounded-full bg-red-500/50 hover:bg-red-500/70 transition-colors"
                                                    title="Xóa"
                                                >
                                                    <svg
                                                        className="w-5 h-5"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                                        />
                                                    </svg>
                                                </button>
                                            </div>
                                            <div className="p-3 text-sm text-foreground/70 truncate">
                                                {img.file.name}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Empty State */}
                            {images.length === 0 && (
                                <div className="text-center py-16 text-foreground/40">
                                    <svg
                                        className="w-16 h-16 mx-auto mb-4 opacity-50"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={1.5}
                                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                        />
                                    </svg>
                                    <p>Chưa có ảnh nào được upload</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
