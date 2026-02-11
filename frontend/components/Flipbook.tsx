"use client";

import React, { useCallback, useEffect, useRef, useState, useMemo } from "react";
import HTMLFlipBook from "react-pageflip";
import { Loader2, ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";

interface Props {
    bookId: string;
    totalPages: number;
    toc?: { title: string; page: number }[];
}

const Page = React.forwardRef<HTMLDivElement, { number: number; src: string }>((props, ref) => {
    return (
        <div className="demoPage bg-white h-full w-full flex items-center justify-center shadow-inner overflow-hidden" ref={ref}>
            <div className="absolute inset-0 bg-gradient-to-r from-gray-100/50 via-transparent to-gray-100/50 pointer-events-none"></div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={props.src}
                alt={`Страница ${props.number}`}
                className="max-w-[95%] max-h-[95%] object-contain pointer-events-none shadow-sm"
                loading="lazy"
            />
            <div className="absolute bottom-6 right-6 text-[11px] font-black text-gray-300 border border-gray-100 px-3 py-1 rounded-full uppercase tracking-tighter bg-white/50 backdrop-blur-sm">
                {props.number}
            </div>
        </div>
    );
});
Page.displayName = "Page";

export default function Flipbook({ bookId, totalPages, toc }: Props) {
    const [pages, setPages] = useState<string[]>([]);
    const [currentPage, setCurrentPage] = useState(0);
    const [inputPage, setInputPage] = useState("1");
    const [dimensions, setDimensions] = useState({ width: 550, height: 780 });
    const bookRef = useRef<any>(null);

    // Responsive sizing
    useEffect(() => {
        const updateSize = () => {
            const w = window.innerWidth;
            if (w < 640) { // Mobile
                setDimensions({ width: w - 20, height: (w - 20) * 1.35 });
            } else if (w < 1024) { // Tablet
                setDimensions({ width: 350, height: 490 });
            } else { // Desktop
                setDimensions({ width: 400, height: 580 });
            }
        };

        window.addEventListener('resize', updateSize);
        updateSize();
        return () => window.removeEventListener('resize', updateSize);
    }, []);

    useEffect(() => {
        const p = [];
        for (let i = 1; i <= totalPages; i++) {
            p.push(`/api/page?book_id=${bookId}&page=${i}`);
        }
        setPages(p);
    }, [bookId, totalPages]);

    useEffect(() => {
        const handleJump = (e: any) => {
            const pageIdx = e.detail;
            if (bookRef.current) {
                bookRef.current.pageFlip().turnToPage(pageIdx);
            }
        };
        window.addEventListener('jump-to-page', handleJump);
        return () => window.removeEventListener('jump-to-page', handleJump);
    }, []);

    const onFlip = useCallback((e: any) => {
        setCurrentPage(e.data);
        setInputPage((e.data + 1).toString());
    }, []);

    const handlePageSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const p = parseInt(inputPage);
        if (!isNaN(p) && p >= 1 && p <= totalPages) {
            bookRef.current.pageFlip().turnToPage(p - 1);
        } else {
            setInputPage((currentPage + 1).toString());
        }
    };

    if (pages.length === 0) return (
        <div className="flex flex-col items-center gap-4">
            <Loader2 className="animate-spin text-emerald-500 w-16 h-16" />
            <span className="text-gray-500 font-bold uppercase tracking-widest text-xs">Загрузка страниц...</span>
        </div>
    );

    return (
        <div className="flex flex-col items-center gap-8 w-full max-w-6xl">
            <div className="relative flex justify-center items-center w-full group">
                {/* Navigation Controls - Desktop only */}
                <button className="hidden lg:flex absolute -left-20 z-10 p-5 bg-gray-900/80 backdrop-blur-xl border border-gray-800 rounded-full hover:bg-emerald-500 hover:text-white transition-all text-gray-400 shadow-[0_0_50px_rgba(0,0,0,0.5)] group-hover:opacity-100 opacity-0 -translate-x-4 group-hover:translate-x-0"
                    onClick={() => bookRef.current?.pageFlip().flipPrev()}>
                    <ChevronLeft size={32} strokeWidth={3} />
                </button>
                <button className="hidden lg:flex absolute -right-20 z-10 p-5 bg-gray-900/80 backdrop-blur-xl border border-gray-800 rounded-full hover:bg-emerald-500 hover:text-white transition-all text-gray-400 shadow-[0_0_50px_rgba(0,0,0,0.5)] group-hover:opacity-100 opacity-0 translate-x-4 group-hover:translate-x-0"
                    onClick={() => bookRef.current?.pageFlip().flipNext()}>
                    <ChevronRight size={32} strokeWidth={3} />
                </button>

                {/* @ts-ignore */}
                <HTMLFlipBook
                    width={dimensions.width}
                    height={dimensions.height}
                    size="fixed"
                    minWidth={dimensions.width}
                    maxWidth={dimensions.width}
                    minHeight={dimensions.height}
                    maxHeight={dimensions.height}
                    maxShadowOpacity={0.5}
                    showCover={true}
                    mobileScrollSupport={true}
                    className="flip-book"
                    ref={bookRef}
                    onFlip={onFlip}
                    usePortrait={window.innerWidth < 1024}
                    startPage={0}
                    drawShadow={true}
                    flippingTime={1000}
                    useMouseEvents={true}
                    swipeDistance={30}
                    showPageCorners={true}
                    disableFlipByClick={false}
                    clickEventForward={true}
                >
                    {pages.map((src, i) => (
                        <Page key={i} number={i + 1} src={src} />
                    ))}
                </HTMLFlipBook>
            </div>

            {/* Pagination / Controls Footer */}
            <div className="flex flex-col md:flex-row items-center gap-6 bg-gray-900/50 backdrop-blur-xl p-4 px-8 rounded-[2rem] border border-gray-800 shadow-2xl w-full max-w-xl">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => bookRef.current?.pageFlip().flipPrev()}
                        className="p-2 hover:bg-gray-800 rounded-full text-gray-400 hover:text-emerald-400 transition-all active:scale-90"
                    >
                        <ChevronLeft size={24} />
                    </button>

                    <form onSubmit={handlePageSubmit} className="flex items-center gap-2">
                        <input
                            type="text"
                            value={inputPage}
                            onChange={(e) => setInputPage(e.target.value)}
                            onBlur={() => setInputPage((currentPage + 1).toString())}
                            className="w-12 bg-gray-800 border border-gray-700 rounded-lg py-1 text-center text-sm font-black text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                        />
                        <span className="text-gray-500 font-bold text-xs uppercase tracking-widest">из {totalPages}</span>
                    </form>

                    <button
                        onClick={() => bookRef.current?.pageFlip().flipNext()}
                        className="p-2 hover:bg-gray-800 rounded-full text-gray-400 hover:text-emerald-400 transition-all active:scale-90"
                    >
                        <ChevronRight size={24} />
                    </button>
                </div>

                <div className="h-4 w-px bg-gray-800 hidden md:block"></div>

                <div className="flex items-center gap-1 w-full md:w-48 bg-gray-800/50 h-1.5 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-300"
                        style={{ width: `${((currentPage + 1) / totalPages) * 100}%` }}
                    ></div>
                </div>
            </div>
        </div>
    );
}
